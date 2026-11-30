import { Coleccion, GarmentType, Product, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEST_ENV } from './setupEnv.js';

// Clave sintética: IndexNow se activa solo en este archivo (vitest aísla los módulos por archivo de test).
const INDEXNOW_TEST_ENV = { INDEXNOW_KEY: 'clave-sintetica-indexnow-0001', INDEXNOW_TIMEOUT_MS: '50' };
const SITE = TEST_ENV.SITE_URL;
const MINUTE_MS = 60 * 1000;

let app;
let ProductoService;
let publicarProductosProgramados;
let memoryDb;
let taxonomy;
let token;
let productCount = 0;

beforeAll(async () => {
  Object.assign(process.env, INDEXNOW_TEST_ENV);
  ({ default: app } = await import('../src/app.js'));
  ({ ProductoService } = await import('../src/services/index.js'));
  ({ publicarProductosProgramados } = await import('../src/jobs/publicacionJob.js'));
  const { signAccessToken } = await import('../src/utils/jwt.js');
  memoryDb = await startMemoryDb();
  const [collection, garmentType] = await Promise.all([Coleccion.findOne(), GarmentType.findOne()]);
  taxonomy = { estilo_id: collection.estilo_id, coleccion_id: collection._id, tipo_id: garmentType._id };

  const admin = await User.create({
    nombre: 'Admin IndexNow',
    email: 'admin-indexnow@example.test',
    rol: 'admin',
    password_hash: 'x'.repeat(60),
  });
  token = signAccessToken({ id: admin.id, email: admin.email, rol: admin.rol });
});

afterAll(async () => {
  await memoryDb?.stop();
});

afterEach(() => vi.unstubAllGlobals());

function stubFetch(implementation = () => Promise.resolve(new Response(null, { status: 202 }))) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const productUrl = (id) => `${SITE}/prenda/${id}`;
const notifiedUrls = (fetchMock) => fetchMock.mock.calls.flatMap(([, init]) => JSON.parse(init.body).urlList);

function createProduct(overrides = {}) {
  productCount += 1;
  return Product.create({
    ...taxonomy,
    sku: `SINT-IDX-${productCount}`,
    slug: `prenda-sintetica-indexnow-${productCount}`,
    titulo: `Prenda sintética IndexNow ${productCount}`,
    precio: 100,
    estado_publicacion: 'publicada',
    ...overrides,
  });
}

describe('GET /indexnow-key.txt', () => {
  it('sirve la clave en texto plano para que el buscador verifique el host', async () => {
    const res = await request(app).get('/indexnow-key.txt');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/plain/);
    expect(res.text).toBe(INDEXNOW_TEST_ENV.INDEXNOW_KEY);
  });
});

describe('IndexNow al cambiar prendas publicadas', () => {
  it('avisa con host, clave, keyLocation y la URL pública al crear una prenda publicada', async () => {
    const fetchMock = stubFetch();
    const created = await ProductoService.crear({ ...taxonomy, titulo: 'Prenda sintética nueva', precio: 90, estado_publicacion: 'publicada' });

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.indexnow.org/indexnow');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/json; charset=utf-8');
    expect(JSON.parse(init.body)).toEqual({
      host: new URL(SITE).host,
      key: INDEXNOW_TEST_ENV.INDEXNOW_KEY,
      keyLocation: `${SITE}/indexnow-key.txt`,
      urlList: [productUrl(created._id)],
    });
  });

  it('no avisa por un borrador, que no tiene URL pública', async () => {
    const fetchMock = stubFetch();
    await ProductoService.crear({ ...taxonomy, titulo: 'Borrador sintético', precio: 90, estado_publicacion: 'borrador' });
    await ProductoService.editar(String((await createProduct({ estado_publicacion: 'borrador' }))._id), { precio: 120 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('avisa al editar una prenda publicada y al despublicarla', async () => {
    const product = await createProduct();
    const fetchMock = stubFetch();
    await ProductoService.editar(String(product._id), { precio: 130 });
    await ProductoService.editar(String(product._id), { estado_publicacion: 'borrador' });
    await vi.waitFor(() => expect(notifiedUrls(fetchMock)).toEqual([productUrl(product._id), productUrl(product._id)]));
  });

  it('avisa al publicar un borrador desde la edición', async () => {
    const draft = await createProduct({ estado_publicacion: 'borrador' });
    const fetchMock = stubFetch();
    await ProductoService.editar(String(draft._id), { estado_publicacion: 'publicada' });
    await vi.waitFor(() => expect(notifiedUrls(fetchMock)).toEqual([productUrl(draft._id)]));
  });

  it('avisa al eliminar una prenda publicada', async () => {
    const product = await createProduct();
    const fetchMock = stubFetch();
    await ProductoService.eliminar(String(product._id));
    await vi.waitFor(() => expect(notifiedUrls(fetchMock)).toEqual([productUrl(product._id)]));
  });

  it('avisa por las prendas que publica el job de programadas', async () => {
    const product = await createProduct({ estado_publicacion: 'programada', publicar_en: new Date(Date.now() - MINUTE_MS) });
    const fetchMock = stubFetch();
    await publicarProductosProgramados();
    await vi.waitFor(() => expect(notifiedUrls(fetchMock)).toContain(productUrl(product._id)));
    expect(await Product.findById(product._id).lean()).toMatchObject({ estado_publicacion: 'publicada' });
  });

  it('avisa por las prendas vendidas al marcar un pedido como pagado', async () => {
    const product = await createProduct();
    const created = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', 'pedido-indexnow-1')
      .send({ ids: [product.id], nombre: 'Cliente Sintético', telefono: '59170009999', consentimiento: { aceptado: true } });
    const orderCode = created.body.pedido.codigo_orden;
    const changeState = (estado) =>
      request(app).patch(`/api/admin/pedidos/${orderCode}`).set('Authorization', `Bearer ${token}`).send({ estado });
    await changeState('confirmado');

    const fetchMock = stubFetch();
    expect((await changeState('pagado')).status).toBe(200);
    await vi.waitFor(() => expect(notifiedUrls(fetchMock)).toEqual([productUrl(product._id)]));
  });
});

describe('IndexNow es best-effort', () => {
  it('no bloquea la edición mientras el buscador no responde', async () => {
    const product = await createProduct();
    const fetchMock = stubFetch(() => new Promise(() => {}));
    await expect(ProductoService.editar(String(product._id), { precio: 140 })).resolves.toMatchObject({ precio: 140 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['un error de red', () => Promise.reject(new TypeError('fetch failed'))],
    ['un rechazo del buscador', () => Promise.resolve(new Response(null, { status: 403 }))],
  ])('tolera %s sin romper la operación', async (_case, implementation) => {
    const product = await createProduct();
    const fetchMock = stubFetch(implementation);
    await expect(ProductoService.editar(String(product._id), { precio: 150 })).resolves.toMatchObject({ precio: 150 });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});
