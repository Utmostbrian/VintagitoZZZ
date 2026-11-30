import { Coleccion, GarmentType, hashPassword, Order, Product, Style, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const PASSWORD = 'ClaveSintetica2026';
const GA4_TIMEOUT_MS = 50;

let app;
let memoryDb;
let taxonomy;
let token;
let orderCount = 0;

beforeAll(async () => {
  // GA4 se activa solo en este archivo: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, { GA4_MEASUREMENT_ID: 'G-TEST', GA4_API_SECRET: 'test-ga4-secret', GA4_TIMEOUT_MS: String(GA4_TIMEOUT_MS) });
  ({ default: app } = await import('../src/app.js'));
  memoryDb = await startMemoryDb();
  const [style, collection, garmentType] = await Promise.all([
    Style.findOne(),
    Coleccion.findOne(),
    GarmentType.findOne(),
  ]);
  taxonomy = { estilo_id: style._id, coleccion_id: collection._id, tipo_id: garmentType._id };

  const email = 'admin-ga4@example.test';
  await User.create({ nombre: 'Admin Sintético', email, rol: 'admin', activo: true, password_hash: await hashPassword(PASSWORD) });
  token = (await request(app).post('/api/auth/login').send({ email, password: PASSWORD })).body.access_token;
});

afterAll(async () => {
  await memoryDb?.stop();
});

afterEach(() => vi.unstubAllGlobals());

async function createConfirmedOrder(gaClientId) {
  orderCount += 1;
  const product = await Product.create({
    ...taxonomy,
    sku: `SINT-GA4-${orderCount}`,
    slug: `prenda-sintetica-ga4-${orderCount}`,
    titulo: `Prenda sintética GA4 ${orderCount}`,
    precio: 100,
    costo: 40,
    estado_publicacion: 'publicada',
  });
  const created = await request(app)
    .post('/api/pedidos')
    .set('Idempotency-Key', `pedido-ga4-${orderCount}`)
    .send({
      ids: [product.id],
      nombre: 'Cliente Sintético',
      telefono: `5917000${String(orderCount).padStart(4, '0')}`,
      consentimiento: { aceptado: true },
      ...(gaClientId && { ga_client_id: gaClientId }),
    });
  const orderCode = created.body.pedido.codigo_orden;
  await changeState(orderCode, 'confirmado');
  return orderCode;
}

const changeState = (orderCode, estado) =>
  request(app).patch(`/api/admin/pedidos/${orderCode}`).set('Authorization', `Bearer ${token}`).send({ estado });

async function expectPaid(orderCode) {
  const response = await changeState(orderCode, 'pagado');
  expect(response.status).toBe(200);
  const order = await Order.findOne({ codigo_orden: orderCode }).lean();
  expect(order.estado_flujo).toBe('pagado');
}

describe('PATCH /api/admin/pedidos/:codigo a pagado con GA4 configurado', () => {
  it('marca el pedido como pagado sin ga_client_id y no llama a GA4', async () => {
    const orderCode = await createConfirmedOrder(null);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expectPaid(orderCode);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('marca el pedido como pagado aunque GA4 responda 500', async () => {
    const orderCode = await createConfirmedOrder('1234.5678');
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expectPaid(orderCode);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('marca el pedido como pagado aunque GA4 no responda', async () => {
    const orderCode = await createConfirmedOrder('1234.5678');
    vi.stubGlobal('fetch', vi.fn((url, { signal }) => new Promise((resolve, reject) => {
      signal?.addEventListener('abort', () => reject(signal.reason));
    })));

    await expectPaid(orderCode);
  }, 5_000);
});
