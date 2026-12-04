import { randomUUID } from 'node:crypto';
import { BusinessDocument, hashPassword, Order, Product, Style, Coleccion, GarmentType, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setupEnv.js';

vi.mock('../src/services/mediaStorage.js', () => ({
  MEDIA_FOLDERS: { documents: 'documents' },
  uploadToCloudinary: vi.fn(async (_buffer, { resourceType }) => ({
    public_id: 'documents/synthetic-expense',
    resource_type: resourceType,
  })),
}));

import app from '../src/app.js';
import { DAY_MS } from '../src/utils/time.js';
import { uploadToCloudinary } from '../src/services/mediaStorage.js';

const PASSWORD = `Clave-${randomUUID()}`;
const RANGE = { desde: '2026-10-01', hasta: '2026-10-14' };

let memoryDb;
let token;
let user;
let taxonomy;
let userCount = 0;

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  const [style, collection, garmentType] = await Promise.all([
    Style.findOne(),
    Coleccion.findOne(),
    GarmentType.findOne(),
  ]);
  taxonomy = { estilo_id: style._id, coleccion_id: collection._id, tipo_id: garmentType._id };
});

afterAll(async () => {
  await memoryDb?.stop();
});

beforeEach(async () => {
  await Promise.all([
    BusinessDocument.deleteMany({}),
    Order.deleteMany({}),
    Product.deleteMany({}),
    User.deleteMany({}),
  ]);
  userCount += 1;
  user = await User.create({
    nombre: 'Admin de prueba',
    email: `admin-reportes-${userCount}@example.test`,
    rol: 'admin',
    activo: true,
    password_hash: await hashPassword(PASSWORD),
  });
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  token = login.body.access_token;
  vi.clearAllMocks();
});

async function createOrder(codigo, total, fecha) {
  return Order.create({
    codigo_orden: codigo,
    total,
    estado_flujo: 'pagado',
    fecha_pago: new Date(`${fecha}T12:00:00.000Z`),
    origen: 'web',
  });
}

async function createExpense({ amount, category, date, notes = 'Factura de prueba' }) {
  return BusinessDocument.create({
    tipo: 'recibo_compra',
    cloudinary_public_id: `documents/${date}-${category}`,
    resource_type: 'raw',
    nombre_original: 'factura.pdf',
    tamano: 100,
    fecha_documento: new Date(`${date}T12:00:00.000Z`),
    notas: notes,
    monto: amount,
    categoria: category,
    subido_por: user._id,
  });
}

async function createSale(codigo, fecha, items) {
  return Order.create({
    codigo_orden: codigo,
    total: items.reduce((sum, item) => sum + item.precio_unitario, 0),
    estado_flujo: 'pagado',
    fecha_pago: new Date(`${fecha}T12:00:00.000Z`),
    origen: 'web',
    items: items.map((item) => ({ product_id: null, titulo: item.sku, talla: null, ...item })),
  });
}

const SOLD_ITEM_LABELS = ['Fecha', 'Pedido', 'Prenda', 'SKU', 'Precio de venta', 'Precio de compra', 'Ganancia bruta'];

async function createProduct(sku, estado_stock) {
  return Product.create({
    ...taxonomy,
    sku,
    slug: sku.toLowerCase(),
    titulo: sku,
    precio: 120,
    costo: 50,
    estado_publicacion: 'publicada',
    estado_stock,
  });
}

const adminGet = (path) => request(app).get(path).set('Authorization', `Bearer ${token}`);

describe('GET /api/admin/dashboard (RF-27)', () => {
  it('devuelve los tres KPI del wireframe, ventas semanales y distribución del inventario', async () => {
    await createOrder('DASH-01', 100, '2026-10-03');
    await createOrder('DASH-02', 80, '2026-10-10');
    await Promise.all([
      createProduct('DASH-AVAILABLE', 'disponible'),
      createProduct('DASH-RESERVED', 'reservada'),
      createProduct('DASH-SOLD', 'vendida'),
    ]);

    const response = await adminGet('/api/admin/dashboard?desde=2026-10-01T00%3A00%3A00.000Z&hasta=2026-10-15T00%3A00%3A00.000Z');

    expect(response.status).toBe(200);
    expect(response.body.kpis).toEqual({
      ventas_totales: { valor: 180 },
      promedio_periodo: { valor: 90, cantidad: 2 },
      mejor_periodo: {
        valor: 100,
        desde: '2026-10-01T00:00:00.000Z',
        hasta: '2026-10-08T00:00:00.000Z',
        porcentaje: 55.6,
      },
    });
    expect(response.body.ventas_semanales.map(({ monto }) => monto)).toEqual([100, 80]);
    expect(response.body.inventario).toEqual({ disponibles: 1, reservadas: 1, vendidas: 1, total: 3 });
  });

  it.each([
    ['vacío', '2026-10-01T00%3A00%3A00.000Z', '2026-10-01T00%3A00%3A00.000Z'],
    ['invertido', '2026-10-15T00%3A00%3A00.000Z', '2026-10-01T00%3A00%3A00.000Z'],
  ])('rechaza un período %s', async (_caso, desde, hasta) => {
    const response = await adminGet(`/api/admin/dashboard?desde=${desde}&hasta=${hasta}`);
    expect(response.status).toBe(422);
    expect(response.body.error.codigo).toBe('DATOS_INVALIDOS');
  });
});

describe('GET /api/admin/reportes/antiguedad (TRD 4.4)', () => {
  it('reparte las prendas disponibles por tramos y marca para revisión las de más de 60 días', async () => {
    const publishedDaysAgo = async (sku, days) => {
      const product = await createProduct(sku, 'disponible');
      product.fecha_publicacion = new Date(Date.now() - days * DAY_MS);
      return product.save();
    };
    await Promise.all([
      publishedDaysAgo('AGE-10', 10),
      publishedDaysAgo('AGE-45', 45),
      publishedDaysAgo('AGE-75', 75),
      publishedDaysAgo('AGE-120', 120),
    ]);

    const response = await adminGet('/api/admin/reportes/antiguedad');

    expect(response.status).toBe(200);
    expect(response.body.tramos.map(({ count }) => count)).toEqual([1, 1, 1, 1]);
    expect(response.body.revision_mayor_60.map(({ sku }) => sku).sort()).toEqual(['AGE-120', 'AGE-75']);
  });
});

describe('GET /api/admin/reportes/finanzas (RF-21)', () => {
  it('consolida ventas, gastos, categorías, período anterior y serie semanal', async () => {
    await Promise.all([
      createOrder('FIN-01', 100, '2026-10-03'),
      createOrder('FIN-02', 80, '2026-10-10'),
      createOrder('FIN-OLD', 40, '2026-09-25'),
      createExpense({ amount: 180, category: 'Inventario', date: '2026-10-04' }),
      createExpense({ amount: 25, category: 'Paquetería', date: '2026-10-12' }),
      createExpense({ amount: 50, category: 'Inventario', date: '2026-09-28' }),
    ]);

    const response = await adminGet(`/api/admin/reportes/finanzas?desde=${RANGE.desde}&hasta=${RANGE.hasta}`);

    expect(response.status).toBe(200);
    expect(response.body.kpis).toEqual({
      ingresos: { valor: 180, anterior: 40 },
      gastos: { valor: 205, anterior: 50 },
      ganancia_neta: { valor: -25, anterior: -10 },
      pedidos: { valor: 2, anterior: 1 },
    });
    expect(response.body.serie).toEqual([
      { desde: '2026-10-01', hasta: '2026-10-07', ingresos: 100, gastos: 180 },
      { desde: '2026-10-08', hasta: '2026-10-14', ingresos: 80, gastos: 25 },
    ]);
    expect(response.body.gastos_por_categoria).toEqual([
      { categoria: 'Inventario', monto: 180 },
      { categoria: 'Paquetería', monto: 25 },
    ]);
    expect(response.body.filas).toHaveLength(4);
  });

  it('persiste gastos enviados con el campo de archivo del contrato y los incluye en el reporte', async () => {
    const response = await request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${token}`)
      .field('tipo', 'recibo_compra')
      .field('monto', '180')
      .field('categoria', 'Inventario')
      .field('fecha_documento', '2026-10-04')
      .attach('archivo', Buffer.from('%PDF-1.4\nSynthetic invoice'), 'factura.pdf');

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ monto: 180, categoria: 'Inventario' });
    expect(uploadToCloudinary).toHaveBeenCalledOnce();
    const report = await adminGet(`/api/admin/reportes/finanzas?desde=${RANGE.desde}&hasta=${RANGE.hasta}`);
    expect(report.body.kpis.gastos.valor).toBe(180);
  });

  it.each([
    ['sin categoría', { monto: '180' }],
    ['sin monto', { categoria: 'Inventario' }],
  ])('rechaza gastos %s antes de subir el archivo', async (_caso, fields) => {
    const upload = request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${token}`)
      .field('tipo', 'recibo_compra');
    Object.entries(fields).forEach(([name, value]) => upload.field(name, value));
    const response = await upload.attach('archivo', Buffer.from('%PDF-1.4\nSynthetic invoice'), 'factura.pdf');

    expect(response.status).toBe(422);
    expect(uploadToCloudinary).not.toHaveBeenCalled();
  });

  it('guarda sin monto ni categoría un documento que no es gasto', async () => {
    const response = await request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${token}`)
      .field('tipo', 'factura')
      .attach('archivo', Buffer.from('%PDF-1.4\nSynthetic invoice'), 'factura.pdf');

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ monto: null, categoria: null });
  });

  it('exporta el detalle con BOM, delimitador seguro y nombre por período', async () => {
    await createExpense({ amount: 25, category: 'Paquetería', date: '2026-10-12', notes: '=HYPERLINK("https://example.test")' });
    const response = await adminGet(`/api/admin/reportes/finanzas?desde=${RANGE.desde}&hasta=${RANGE.hasta}&formato=csv`);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toContain('finanzas-2026-10-01_2026-10-14.csv');
    expect(response.text.charCodeAt(0)).toBe(0xfeff);
    expect(response.text).toMatch(/"'=HYPERLINK\(""https:\/\/example\.test""\)"/);
  });

  it('detalla cada prenda vendida en el período con precio de venta, de compra y ganancia bruta', async () => {
    await Promise.all([
      createSale('FIN-PR-1', '2026-10-03', [
        { sku: 'PR-COSTO', titulo: 'Blazer', precio_unitario: 120, costo_unitario: 45 },
        { sku: 'PR-SIN-COSTO', titulo: 'Falda', precio_unitario: 80, costo_unitario: null },
      ]),
      createSale('FIN-PR-OLD', '2026-09-25', [{ sku: 'PR-VIEJA', precio_unitario: 60, costo_unitario: 10 }]),
    ]);

    const response = await adminGet(`/api/admin/reportes/finanzas?desde=${RANGE.desde}&hasta=${RANGE.hasta}`);

    const detail = response.body.detalle_prendas;
    expect(detail.titulo).toBe('Prendas vendidas');
    expect(detail.columnas.map(({ etiqueta }) => etiqueta)).toEqual(SOLD_ITEM_LABELS);
    expect(detail.columnas.filter(({ formato }) => formato === 'moneda').map(({ clave }) => clave))
      .toEqual(['precio_venta', 'precio_compra', 'ganancia_bruta']);
    expect(detail.filas).toEqual([
      { fecha: '2026-10-03', pedido: 'FIN-PR-1', prenda: 'Blazer', sku: 'PR-COSTO', precio_venta: 120, precio_compra: 45, ganancia_bruta: 75 },
      { fecha: '2026-10-03', pedido: 'FIN-PR-1', prenda: 'Falda', sku: 'PR-SIN-COSTO', precio_venta: 80, precio_compra: null, ganancia_bruta: null },
    ]);
  });

  it('exporta en el CSV la sección de prendas vendidas con las mismas columnas y celdas vacías sin costo', async () => {
    await createSale('FIN-CSV-1', '2026-10-05', [
      { sku: 'CSV-COSTO', titulo: 'Blazer', precio_unitario: 120, costo_unitario: 45 },
      { sku: 'CSV-SIN-COSTO', titulo: 'Falda', precio_unitario: 80, costo_unitario: null },
    ]);

    const response = await adminGet(`/api/admin/reportes/finanzas?desde=${RANGE.desde}&hasta=${RANGE.hasta}&formato=csv`);
    const lines = response.text.replace('\uFEFF', '').split('\r\n');
    const sectionStart = lines.indexOf('Prendas vendidas');

    expect(lines[0]).toBe('Fecha;Tipo;Concepto;Categoría;Monto');
    expect(lines[sectionStart - 1]).toBe('');
    expect(lines.slice(sectionStart + 1)).toEqual([
      SOLD_ITEM_LABELS.join(';'),
      '2026-10-05;FIN-CSV-1;Blazer;CSV-COSTO;120;45;75',
      '2026-10-05;FIN-CSV-1;Falda;CSV-SIN-COSTO;80;;',
    ]);
  });

  it('la ganancia por prendas solo suma las que tienen precio de compra y cuenta aparte las que no', async () => {
    await createSale('GAN-1', '2026-10-03', [
      { sku: 'GAN-COSTO', precio_unitario: 120, costo_unitario: 45 },
      { sku: 'GAN-CERO', precio_unitario: 30, costo_unitario: 0 },
      { sku: 'GAN-SIN-COSTO', precio_unitario: 80, costo_unitario: null },
    ]);

    const response = await adminGet(`/api/admin/reportes/ganancia?desde=${RANGE.desde}&hasta=${RANGE.hasta}`);

    expect(response.body).toMatchObject({
      total_ingresos: 230,
      total_costo: 45,
      ganancia_neta: 105,
      prendas_con_costo: 2,
      prendas_sin_costo: 1,
    });
  });

  it('devuelve 422 para fechas inválidas y 404 para un reporte desconocido', async () => {
    const invalid = await adminGet('/api/admin/reportes/finanzas?desde=ayer&hasta=2026-10-14');
    const unknown = await adminGet('/api/admin/reportes/no-existe');
    expect(invalid.status).toBe(422);
    expect(unknown.status).toBe(404);
  });
});
