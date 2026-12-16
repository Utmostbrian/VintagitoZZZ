import { Coleccion, GarmentType, hashPassword, Order, Product, Style, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { buildForecastDataset } from '../src/services/forecastDataset.js';
import { DAY_MS, isoDay, MINUTE_MS, WEEK_MS } from '../src/utils/time.js';

// Pedido del usuario (16/12/2026): el dueño marca a mano como agotada la prenda que vendió fuera de la web.
const PASSWORD = 'ClaveSintetica2026';
const PRODUCT_PRICE = 180;
const PRODUCT_COST = 70;

let memoryDb;
let taxonomy;
let productCount = 0;
let adminToken;
let adminId;
let curatorToken;

async function login(rol) {
  const email = `${rol}-venta-manual@example.test`;
  const user = await User.create({ nombre: `${rol} sintético`, email, rol, activo: true, password_hash: await hashPassword(PASSWORD) });
  const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return { token: response.body.access_token, id: user.id };
}

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  const [style, collection, garmentType] = await Promise.all([
    Style.findOne(),
    Coleccion.findOne(),
    GarmentType.findOne(),
  ]);
  taxonomy = { estilo_id: style._id, coleccion_id: collection._id, tipo_id: garmentType._id };
  ({ token: adminToken, id: adminId } = await login('admin'));
  ({ token: curatorToken } = await login('curador'));
});

afterAll(async () => {
  await memoryDb?.stop();
});

beforeEach(async () => {
  await Promise.all([Product.deleteMany({}), Order.deleteMany({})]);
});

function createProduct(overrides = {}) {
  productCount += 1;
  return Product.create({
    ...taxonomy,
    sku: `SINT-MAN-${productCount}`,
    slug: `prenda-sintetica-manual-${productCount}`,
    titulo: `Prenda sintética manual ${productCount}`,
    talla_etiqueta: 'M',
    precio: PRODUCT_PRICE,
    costo: PRODUCT_COST,
    estado_publicacion: 'publicada',
    ...overrides,
  });
}

// Pedido web sintético: pagado o entregado deja sus prendas vendidas; pendiente o confirmado, reservadas por él.
async function createWebOrder(estado, products) {
  const now = new Date();
  const sold = ['pagado', 'entregado'].includes(estado);
  const [order] = await Order.create([{
    codigo_orden: 'ORD-WEB-1',
    origen: 'web',
    estado_flujo: estado,
    fecha_pago: sold ? now : null,
    reserva_expira: sold ? null : new Date(now.getTime() + 30 * MINUTE_MS),
    total: products.reduce((total, product) => total + product.precio, 0),
    items: products.map((product) => ({
      product_id: product._id, titulo: product.titulo, sku: product.sku, precio_unitario: product.precio,
    })),
    historial_estados: [{ estado, fecha: now, actor: 'cliente' }],
  }]);
  if (!sold) {
    await Product.updateMany(
      { _id: { $in: products.map((product) => product._id) } },
      { $set: { estado_stock: 'reservada', reservado_hasta: order.reserva_expira, reservado_orden: order._id } },
    );
  }
  return order;
}

// El admin manda el estado que ve en la fila; por defecto, el opuesto al que pide.
const setStock = (product, estado_stock, { from = estado_stock === 'vendida' ? 'disponible' : 'vendida', token = adminToken } = {}) =>
  request(app)
    .patch(`/api/admin/productos/${product.id}/estado`)
    .set('Authorization', `Bearer ${token}`)
    .send({ estado_stock, estado_actual: from });

async function financeIncome() {
  const now = Date.now();
  const response = await request(app)
    .get(`/api/admin/reportes/finanzas?desde=${isoDay(new Date(now - DAY_MS))}&hasta=${isoDay(new Date(now + DAY_MS))}`)
    .set('Authorization', `Bearer ${adminToken}`);
  expect(response.status).toBe(200);
  return response.body.kpis.ingresos.valor;
}

async function dashboardSales() {
  const now = Date.now();
  const response = await request(app)
    .get(`/api/admin/dashboard?desde=${new Date(now - DAY_MS).toISOString()}&hasta=${new Date(now + DAY_MS).toISOString()}`)
    .set('Authorization', `Bearer ${adminToken}`);
  expect(response.status).toBe(200);
  return response.body.kpis.ventas_totales.valor;
}

async function forecastSales() {
  const rows = await buildForecastDataset(new Date(Date.now() + 2 * WEEK_MS));
  return rows.reduce((total, row) => total + row.vendidas, 0);
}

async function adminRow(product) {
  const response = await request(app).get(`/api/admin/productos?q=${product.sku}`).set('Authorization', `Bearer ${adminToken}`);
  return response.body.items.find((item) => item._id === product.id);
}

describe('PATCH /api/admin/productos/:id/estado', () => {
  it('marcar Agotado registra un pedido manual pagado que cuentan finanzas, dashboard y predicción', async () => {
    const product = await createProduct();

    const response = await setStock(product, 'vendida');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ estado_stock: 'vendida', codigo_orden: expect.stringMatching(/^ORD-\d{4}-\d{3,}$/) });
    const sold = await Product.findById(product.id).lean();
    expect(sold.estado_stock).toBe('vendida');
    expect(sold.fecha_venta).toBeInstanceOf(Date);
    const order = await Order.findOne({ codigo_orden: response.body.codigo_orden }).lean();
    expect(order).toMatchObject({
      origen: 'manual',
      estado_flujo: 'pagado',
      cliente_id: null,
      total: PRODUCT_PRICE,
      items: [{ product_id: product._id, sku: product.sku, talla: 'M', precio_unitario: PRODUCT_PRICE, costo_unitario: PRODUCT_COST }],
      historial_estados: [{ estado: 'pagado', actor: adminId }],
    });
    expect(order.fecha_pago).toBeInstanceOf(Date);

    expect(await financeIncome()).toBe(PRODUCT_PRICE);
    expect(await dashboardSales()).toBe(PRODUCT_PRICE);
    expect(await forecastSales()).toBe(1);
    expect(await adminRow(product)).toMatchObject({ estado_stock: 'vendida' });
  });

  it('volver a Disponible anula el pedido manual y deja de contar en finanzas, dashboard y predicción', async () => {
    const product = await createProduct();
    const { body: sale } = await setStock(product, 'vendida');

    const response = await setStock(product, 'disponible');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ estado_stock: 'disponible', codigo_orden: sale.codigo_orden });
    const restored = await Product.findById(product.id).lean();
    expect(restored).toMatchObject({ estado_stock: 'disponible', fecha_venta: null });
    const order = await Order.findOne({ codigo_orden: sale.codigo_orden }).lean();
    expect(order.estado_flujo).toBe('cancelado');
    expect(order.historial_estados.map(({ estado, actor }) => [estado, actor])).toEqual([['pagado', adminId], ['cancelado', adminId]]);

    expect(await financeIncome()).toBe(0);
    expect(await dashboardSales()).toBe(0);
    expect(await forecastSales()).toBe(0);
    expect(await adminRow(product)).toMatchObject({ estado_stock: 'disponible' });
  });

  it('devolver una venta web de una sola prenda cancela el pedido con motivo devolución y descuenta de finanzas', async () => {
    const product = await createProduct({ estado_stock: 'vendida', fecha_venta: new Date() });
    await createWebOrder('pagado', [product]);
    expect(await financeIncome()).toBe(PRODUCT_PRICE);

    const response = await setStock(product, 'disponible');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ estado_stock: 'disponible', codigo_orden: 'ORD-WEB-1' });
    expect(await Product.findById(product.id).lean()).toMatchObject({ estado_stock: 'disponible', fecha_venta: null });
    const order = await Order.findOne({ codigo_orden: 'ORD-WEB-1' }).lean();
    expect(order.estado_flujo).toBe('cancelado');
    expect(order.historial_estados.at(-1)).toMatchObject({ estado: 'cancelado', actor: adminId, motivo: 'devolucion' });
    expect(await financeIncome()).toBe(0);
    expect(await dashboardSales()).toBe(0);
    expect(await forecastSales()).toBe(0);
  });

  it('devolver una prenda de un pedido web entregado con varias prendas la saca del pedido y baja el total', async () => {
    const returned = await createProduct({ estado_stock: 'vendida', fecha_venta: new Date() });
    const kept = await createProduct({ estado_stock: 'vendida', fecha_venta: new Date(), precio: 90 });
    await createWebOrder('entregado', [returned, kept]);

    const response = await setStock(returned, 'disponible');

    expect(response.status).toBe(200);
    const order = await Order.findOne({ codigo_orden: 'ORD-WEB-1' }).lean();
    expect(order).toMatchObject({ estado_flujo: 'entregado', total: 90, items: [{ product_id: kept._id }] });
    expect(order.historial_estados.at(-1)).toMatchObject({ estado: 'entregado', actor: adminId, motivo: 'devolucion' });
    expect((await Product.findById(returned.id).lean()).estado_stock).toBe('disponible');
    expect((await Product.findById(kept.id).lean()).estado_stock).toBe('vendida');
    expect(await financeIncome()).toBe(90);
    expect(await dashboardSales()).toBe(90);
  });

  it('Agotado sobre una prenda reservada por un pedido pendiente lo deja pagado y vende todas sus prendas', async () => {
    const product = await createProduct();
    const other = await createProduct();
    const order = await createWebOrder('pendiente', [product, other]);

    const response = await setStock(product, 'vendida', { from: 'reservada' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ estado_stock: 'vendida', codigo_orden: order.codigo_orden });
    const paid = await Order.findById(order._id).lean();
    expect(paid.estado_flujo).toBe('pagado');
    expect(paid.fecha_pago).toBeInstanceOf(Date);
    expect(paid.historial_estados.slice(1).map(({ estado, actor }) => [estado, actor])).toEqual([['confirmado', adminId], ['pagado', adminId]]);
    for (const item of [product, other]) {
      expect(await Product.findById(item.id).lean()).toMatchObject({ estado_stock: 'vendida', reservado_orden: null, reservado_hasta: null });
    }
    expect(await financeIncome()).toBe(2 * PRODUCT_PRICE);
    expect(await Order.countDocuments({ origen: 'manual' })).toBe(0);
  });

  it('Disponible sobre una prenda reservada cancela su pedido y libera todas sus prendas', async () => {
    const product = await createProduct();
    const other = await createProduct();
    const order = await createWebOrder('confirmado', [product, other]);

    const response = await setStock(product, 'disponible', { from: 'reservada' });

    expect(response.status).toBe(200);
    expect((await Order.findById(order._id).lean()).estado_flujo).toBe('cancelado');
    for (const item of [product, other]) {
      expect(await Product.findById(item.id).lean()).toMatchObject({ estado_stock: 'disponible', reservado_orden: null });
    }
    expect(await financeIncome()).toBe(0);
  });

  it('dos admins cambian a la vez una prenda reservada: uno gana y el otro recibe 409', async () => {
    const product = await createProduct();
    const order = await createWebOrder('pendiente', [product]);

    const responses = await Promise.all([setStock(product, 'vendida', { from: 'reservada' }), setStock(product, 'disponible', { from: 'reservada' })]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const final = await Order.findById(order._id).lean();
    expect(['pagado', 'cancelado']).toContain(final.estado_flujo);
  });

  it('dos admins devuelven a la vez la misma venta web: uno gana y el otro recibe 409', async () => {
    const product = await createProduct({ estado_stock: 'vendida', fecha_venta: new Date() });
    await createWebOrder('pagado', [product]);

    const responses = await Promise.all([setStock(product, 'disponible'), setStock(product, 'disponible')]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect((await Order.findOne({ codigo_orden: 'ORD-WEB-1' }).lean()).historial_estados).toHaveLength(2);
  });

  it('dos admins marcan Agotado a la vez: uno gana y el otro recibe 409, con un solo pedido', async () => {
    const product = await createProduct();

    const responses = await Promise.all([setStock(product, 'vendida'), setStock(product, 'vendida')]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await Order.countDocuments({ origen: 'manual' })).toBe(1);
    expect(await financeIncome()).toBe(PRODUCT_PRICE);
  });

  it('dos admins deshacen a la vez: uno gana y el otro recibe 409', async () => {
    const product = await createProduct();
    await setStock(product, 'vendida');

    const responses = await Promise.all([setStock(product, 'disponible'), setStock(product, 'disponible')]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect((await Product.findById(product.id).lean()).estado_stock).toBe('disponible');
    expect(await Order.countDocuments({ origen: 'manual', estado_flujo: 'cancelado' })).toBe(1);
  });

  it('una prenda reservada por un pedido vigente no se marca a mano', async () => {
    const product = await createProduct({ estado_stock: 'reservada', reservado_hasta: new Date(Date.now() + 30 * MINUTE_MS) });

    const response = await setStock(product, 'vendida');

    expect(response.status).toBe(409);
    expect((await Product.findById(product.id).lean()).estado_stock).toBe('reservada');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('una reserva vencida cuenta como disponible y se puede marcar Agotado', async () => {
    const product = await createProduct({ estado_stock: 'reservada', reservado_hasta: new Date(Date.now() - MINUTE_MS) });

    const response = await setStock(product, 'vendida');

    expect(response.status).toBe(200);
    expect(await Product.findById(product.id).lean()).toMatchObject({ estado_stock: 'vendida', reservado_hasta: null, reservado_orden: null });
  });

  it('una prenda en borrador también se marca: la venta fuera de la web no depende del catálogo', async () => {
    const product = await createProduct({ estado_publicacion: 'borrador' });

    expect((await setStock(product, 'vendida')).status).toBe(200);
  });

  it('pedir Disponible sobre una prenda disponible responde 409 sin tocar nada', async () => {
    const product = await createProduct();

    expect((await setStock(product, 'disponible')).status).toBe(409);
    expect(await Order.countDocuments()).toBe(0);
  });

  it('el curador recibe 403 y no recibe el pedido de la prenda', async () => {
    const product = await createProduct();

    expect((await setStock(product, 'vendida', { token: curatorToken })).status).toBe(403);
    expect((await Product.findById(product.id).lean()).estado_stock).toBe('disponible');
    const list = await request(app).get(`/api/admin/productos?q=${product.sku}`).set('Authorization', `Bearer ${curatorToken}`);
    expect(list.body.items[0]).not.toHaveProperty('pedido');
  });

  it('responde 409 sin tocar nada si la prenda ya no está en el estado que vio el admin', async () => {
    const product = await createProduct({ estado_stock: 'vendida', fecha_venta: new Date() });
    await createWebOrder('pagado', [product]);

    expect((await setStock(product, 'disponible', { from: 'reservada' })).status).toBe(409);
    expect((await Order.findOne({ codigo_orden: 'ORD-WEB-1' }).lean()).estado_flujo).toBe('pagado');
  });

  it('rechaza un estado fuera de Disponible y Agotado con 422, y una prenda inexistente con 404', async () => {
    const product = await createProduct();

    expect((await setStock(product, 'reservada')).status).toBe(422);
    const missing = await request(app)
      .patch(`/api/admin/productos/${new Product()._id}/estado`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estado_stock: 'vendida', estado_actual: 'disponible' });
    expect(missing.status).toBe(404);
  });
});
