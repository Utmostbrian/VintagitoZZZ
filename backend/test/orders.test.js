import { Coleccion, Customer, GarmentType, hashPassword, Order, PHONE_FORMAT_MESSAGE, Product, Style, User } from '@vintagitozzz/database';
import mongoose from 'mongoose';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { liberarReservasExpiradas } from '../src/jobs/reservaJob.js';
import ReservaService from '../src/services/ReservaService.js';
import { MINUTE_MS } from '../src/utils/time.js';
import { TEST_ENV } from './setupEnv.js';

const PASSWORD = 'ClaveSintetica2026';
const PRODUCT_PRICE = 120;
const PRODUCT_COST = 50;
const EXTENSION_MINUTES = 15;

let memoryDb;
let taxonomy;
let productCount = 0;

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

function createProduct() {
  productCount += 1;
  return Product.create({
    ...taxonomy,
    sku: `SINT-PED-${productCount}`,
    slug: `prenda-sintetica-pedido-${productCount}`,
    titulo: `Prenda sintética ${productCount}`,
    precio: PRODUCT_PRICE,
    costo: PRODUCT_COST,
    estado_publicacion: 'publicada',
  });
}

const createOrder = (body, idempotencyKey) =>
  request(app).post('/api/pedidos').set('Idempotency-Key', idempotencyKey).send(body);

const publicItem = (product) => ({
  product_id: product.id,
  titulo: product.titulo,
  sku: product.sku,
  talla: null,
  precio_unitario: PRODUCT_PRICE,
});

const orderBody = (product, overrides = {}) => ({
  ids: [product.id],
  nombre: 'Cliente Sintético',
  telefono: `5910000${String(productCount).padStart(4, '0')}`,
  consentimiento: { aceptado: true },
  ...overrides,
});

async function adminToken() {
  const email = `admin-pedidos-${productCount}@example.test`;
  await User.create({ nombre: 'Admin Sintético', email, rol: 'admin', activo: true, password_hash: await hashPassword(PASSWORD) });
  const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return response.body.access_token;
}

describe('POST /api/pedidos', () => {
  it('crea el pedido con el consentimiento que envía la tienda y guarda fecha y versión del aviso', async () => {
    const product = await createProduct();
    const body = orderBody(product);
    const response = await createOrder(body, `pedido-${productCount}`);
    expect(response.status).toBe(201);
    const customer = await Customer.findOne({ telefono: body.telefono }).lean();
    expect(customer.consentimiento).toEqual({
      aceptado: true,
      fecha: expect.any(Date),
      version_aviso: TEST_ENV.PRIVACY_NOTICE_VERSION,
    });
  });

  it('rechaza con 422 un consentimiento no aceptado', async () => {
    const product = await createProduct();
    const response = await createOrder(orderBody(product, { consentimiento: { aceptado: false } }), `pedido-${productCount}`);
    expect(response.status).toBe(422);
    expect(response.body.error.codigo).toBe('DATOS_INVALIDOS');
  });

  it('dos formatos del mismo teléfono son el mismo cliente, guardado solo con dígitos', async () => {
    const digits = '59171234567';
    const first = await createProduct();
    const firstResponse = await createOrder(orderBody(first, { telefono: '+591 7123 4567' }), `pedido-${productCount}`);
    const second = await createProduct();
    const secondResponse = await createOrder(orderBody(second, { telefono: digits }), `pedido-${productCount}`);
    expect([firstResponse.status, secondResponse.status]).toEqual([201, 201]);
    const customers = await Customer.find({ telefono: { $in: [digits, '+591 7123 4567'] } }).lean();
    expect(customers.map((customer) => customer.telefono)).toEqual([digits]);
    const orderCodes = [firstResponse, secondResponse].map((response) => response.body.pedido.codigo_orden);
    const orders = await Order.find({ codigo_orden: { $in: orderCodes } }).lean();
    expect(orders.map((order) => String(order.cliente_id))).toEqual([customers[0]._id, customers[0]._id].map(String));
  });

  it('rechaza con 422 y un mensaje claro un teléfono que no es internacional', async () => {
    const product = await createProduct();
    const response = await createOrder(orderBody(product, { telefono: '7000-12' }), `pedido-${productCount}`);
    expect(response.status).toBe(422);
    expect(response.body.error).toMatchObject({ codigo: 'DATOS_INVALIDOS', mensaje: PHONE_FORMAT_MESSAGE });
    expect(await Customer.exists({ telefono: { $in: ['7000-12', '700012'] } })).toBeNull();
  });

  it('el modelo Customer valida el teléfono aunque el servicio se llame sin pasar por la ruta', async () => {
    const product = await createProduct();
    const datos = { ids: [product.id], nombre: 'Cliente Sintético', telefono: '12' };
    await expect(ReservaService.reservar(datos, `pedido-${productCount}`)).rejects.toBeInstanceOf(mongoose.Error.ValidationError);
    expect(await Customer.exists({ telefono: '12' })).toBeNull();
  });

  it('copia el costo de la prenda en el pedido', async () => {
    const product = await createProduct();
    const response = await createOrder(orderBody(product), `pedido-${productCount}`);
    const order = await Order.findOne({ codigo_orden: response.body.pedido.codigo_orden }).lean();
    expect(order.items[0].costo_unitario).toBe(PRODUCT_COST);
  });

  it('no devuelve el costo de la prenda al crear el pedido', async () => {
    const product = await createProduct();
    const response = await createOrder(orderBody(product), `pedido-${productCount}`);
    expect(response.status).toBe(201);
    expect(response.body.pedido.items).toEqual([publicItem(product)]);
    expect(response.body).toHaveProperty('whatsapp_url');
    expect(response.body.pedido).not.toHaveProperty('cliente');
    expect(response.body.pedido.cliente_id?.telefono).toBeUndefined();
  });

  it('tampoco lo devuelve al repetir la Idempotency-Key', async () => {
    const product = await createProduct();
    const body = orderBody(product);
    const idempotencyKey = `pedido-${productCount}`;
    await createOrder(body, idempotencyKey);
    const response = await createOrder(body, idempotencyKey);
    expect(response.status).toBe(200);
    expect(response.body.pedido.items).toEqual([publicItem(product)]);
    expect(response.body).toHaveProperty('whatsapp_url');
    expect(response.body.pedido.cliente_id?.telefono).toBeUndefined();
  });

  it('409 de reserva devuelve los IDs en conflicto en details.ids', async () => {
    const product = await createProduct();
    // Primera reserva exitosa
    await createOrder(orderBody(product), `pedido-res-1-${productCount}`);

    // Segunda reserva sobre la misma prenda debe fallar con 409 y details.ids
    const response = await createOrder(orderBody(product), `pedido-res-2-${productCount}`);
    expect(response.status).toBe(409);
    expect(response.body.error.codigo).toBe('NO_DISPONIBLE');
    expect(response.body.error.detalles).toHaveProperty('ids');
    expect(response.body.error.detalles.ids).toContain(product.id);
  });
});

describe('PATCH /api/admin/pedidos/:codigo con minutos_extension', () => {
  it('extiende la reserva de un pedido pendiente', async () => {
    const product = await createProduct();
    const created = await createOrder(orderBody(product), `pedido-${productCount}`);
    const orderCode = created.body.pedido.codigo_orden;
    const requestedAt = Date.now();
    const response = await request(app)
      .patch(`/api/admin/pedidos/${orderCode}`)
      .set('Authorization', `Bearer ${await adminToken()}`)
      .send({ minutos_extension: EXTENSION_MINUTES });
    expect(response.status).toBe(200);
    const order = await Order.findOne({ codigo_orden: orderCode }).lean();
    expect(order.reserva_expira.getTime()).toBeGreaterThanOrEqual(requestedAt + EXTENSION_MINUTES * MINUTE_MS);
    expect(order.estado_flujo).toBe('pendiente');
  });

  it('liberarReservasExpiradas cancela órdenes pendientes expiradas', async () => {
    const product = await createProduct();
    const created = await createOrder(orderBody(product), `pedido-exp-${productCount}`);
    const orderCode = created.body.pedido.codigo_orden;

    // Simula que la reserva expiró hace 5 minutos
    const pasado = new Date(Date.now() - 5 * 60_000);
    await Promise.all([
      Order.updateOne({ codigo_orden: orderCode }, { $set: { reserva_expira: pasado } }),
      Product.updateOne({ _id: product._id }, { $set: { reservado_hasta: pasado } }),
    ]);

    await liberarReservasExpiradas();

    const [orderActualizada, productActualizado] = await Promise.all([
      Order.findOne({ codigo_orden: orderCode }).lean(),
      Product.findById(product._id).lean(),
    ]);

    expect(orderActualizada.estado_flujo).toBe('cancelado');
    expect(productActualizado.estado_stock).toBe('disponible');
  });
});
