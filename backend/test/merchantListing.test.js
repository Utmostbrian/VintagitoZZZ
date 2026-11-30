import { Coleccion, GarmentType, MERCHANT_POLICIES_BLOCK, Product, SiteContent, Style, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import { JSDOM } from 'jsdom';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { IndexNowService } from '../src/services/index.js';
import { signAccessToken } from '../src/utils/jwt.js';
import { TEST_ENV } from './setupEnv.js';

const SITE = TEST_ENV.SITE_URL;
const CURRENCY = TEST_ENV.CURRENCY_CODE;
const SECRET_COST = 98765;
const HOUR_MS = 60 * 60 * 1000;
const CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';
const IMAGE_BASE = `https://res.cloudinary.com/${TEST_ENV.CLOUDINARY_CLOUD_NAME}/image/upload/${TEST_ENV.CLOUDINARY_FOLDER}`;
const SHIPPING = { pais: 'BO', costo: 15, dias_preparacion: { min: 0, max: 1 }, dias_transito: { min: 1, max: 3 } };
const RETURNS = { pais: 'BO', categoria: 'plazo_limitado', dias: 7, metodo: 'tienda', cargo: 'cliente' };
const XML_BREAKING_TITLE = 'Falda <b>larga</b> & ]]> corta';
const XML_BREAKING_DESCRIPTION = 'Lino & seda ]]><item><g:id>FALSO</g:id></item>';

let memoryDb;
let adminToken;
let curatorToken;
let garmentType;
const products = {};

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  garmentType = await GarmentType.findOne();
  await SiteContent.create([
    { bloque: 'seo', titulo: 'Tienda Sintética', texto: 'Ropa usada sintética para pruebas' },
    { bloque: MERCHANT_POLICIES_BLOCK, envio: SHIPPING, devoluciones: RETURNS },
  ]);
  const style = await Style.create({ nombre: 'Estilo Feed', slug: 'estilo-feed', orden: 95 });
  const collection = await Coleccion.create({ nombre: 'Colección Feed', slug: 'coleccion-feed', estilo_id: style._id });
  const admin = await User.create({ nombre: 'Admin Feed', email: 'admin-feed@example.test', rol: 'admin', password_hash: 'x'.repeat(60) });
  adminToken = signAccessToken({ id: admin.id, email: admin.email, rol: admin.rol });
  const curator = await User.create({ nombre: 'Curador Feed', email: 'curador-feed@example.test', rol: 'curador', password_hash: 'x'.repeat(60) });
  curatorToken = signAccessToken({ id: curator.id, email: curator.email, rol: curator.rol });

  const make = (key, overrides = {}) =>
    Product.create({
      sku: `VTZ-FEED-${key.toUpperCase()}`,
      slug: `feed-${key}`,
      titulo: `Prenda ${key}`,
      descripcion: `Descripción de ${key}`,
      precio: 150.5,
      costo: SECRET_COST,
      talla_etiqueta: 'M',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
      estado_publicacion: 'publicada',
      estado_stock: 'disponible',
      imagenes: ['products/foto-a', 'products/foto-b'],
      ...overrides,
    }).then((product) => { products[key] = product; });

  await Promise.all([
    make('disponible', { titulo: 'Chaqueta "única" <denim>' }),
    make('reservada', { estado_stock: 'reservada', reservado_hasta: new Date(Date.now() + HOUR_MS) }),
    make('vencida', { estado_stock: 'reservada', reservado_hasta: new Date(Date.now() - HOUR_MS) }),
    make('vendida', { estado_stock: 'vendida' }),
    make('borrador', { estado_publicacion: 'borrador' }),
    make('programada', { estado_publicacion: 'programada', publicar_en: new Date(Date.now() + HOUR_MS) }),
    make('sinfoto', { imagenes: [] }),
    make('escapada', { titulo: XML_BREAKING_TITLE, descripcion: XML_BREAKING_DESCRIPTION }),
  ]);
});

afterAll(async () => {
  await memoryDb?.stop();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const parseXml = (xml) => new JSDOM(xml, { contentType: 'application/xml' }).window.document;
const field = (element, name) => element.getElementsByTagName(name)[0]?.textContent;
const fields = (element, name) => [...element.getElementsByTagName(name)].map(({ textContent }) => textContent);

describe('GET /api/seo/merchant-feed.xml', () => {
  const getFeed = () => request(app).get('/api/seo/merchant-feed.xml');
  let res;
  let items;
  let catalogReads;

  beforeAll(async () => {
    const productFind = vi.spyOn(Product, 'find');
    res = await getFeed();
    catalogReads = productFind.mock.calls.length;
    productFind.mockRestore();
    const document = parseXml(res.text);
    items = new Map([...document.getElementsByTagName('item')].map((item) => [field(item, 'g:id'), item]));
  });

  it('responde RSS 2.0 con el namespace de Google, cacheable y sin datos privados', () => {
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/xml/);
    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    const document = parseXml(res.text);
    expect(document.documentElement.tagName).toBe('rss');
    expect(document.documentElement.getAttribute('xmlns:g')).toBe('http://base.google.com/ns/1.0');
    const channel = document.getElementsByTagName('channel')[0];
    expect(field(channel, 'title')).toBe('Tienda Sintética');
    expect(field(channel, 'link')).toBe(`${SITE}/`);
    expect(res.text).not.toContain('costo');
    expect(res.text).not.toContain(String(SECRET_COST));
  });

  it('lista solo prendas publicadas, con foto y no vendidas', () => {
    expect([...items.keys()].filter((sku) => sku.startsWith('VTZ-FEED-')).sort())
      .toEqual(['VTZ-FEED-DISPONIBLE', 'VTZ-FEED-ESCAPADA', 'VTZ-FEED-RESERVADA', 'VTZ-FEED-VENCIDA']);
  });

  it('escapa <, & y ]]> de la base: el XML sigue válido y no admite ítems inyectados', () => {
    const item = items.get('VTZ-FEED-ESCAPADA');
    expect(field(item, 'g:title')).toBe(XML_BREAKING_TITLE);
    expect(field(item, 'g:description')).toBe(XML_BREAKING_DESCRIPTION);
    expect(items.has('FALSO')).toBe(false);
    expect(res.text).not.toContain(']]>');
    expect(res.text).toContain('Falda &lt;b&gt;larga&lt;/b&gt; &amp; ]]&gt; corta');
  });

  it('sirve desde la caché en memoria mientras no vence: una sola lectura del catálogo', async () => {
    const productFind = vi.spyOn(Product, 'find');
    const siteContentFind = vi.spyOn(SiteContent, 'find');
    await Product.create({
      sku: 'VTZ-FEED-NUEVA', slug: 'feed-nueva', titulo: 'Prenda nueva', precio: 10,
      estilo_id: products.disponible.estilo_id, coleccion_id: products.disponible.coleccion_id,
      tipo_id: garmentType._id, estado_publicacion: 'publicada', imagenes: ['products/foto-a'],
    });

    const again = await getFeed();

    expect(catalogReads).toBe(1);
    expect(productFind).not.toHaveBeenCalled();
    expect(siteContentFind).not.toHaveBeenCalled();
    expect(again.status).toBe(200);
    expect(again.headers['cache-control']).toBe(CACHE_CONTROL);
    expect(again.text).toBe(res.text);
    expect(again.text).not.toContain('VTZ-FEED-NUEVA');
  });

  it('describe cada prenda con los atributos de Merchant Center y la moneda configurada', () => {
    const item = items.get('VTZ-FEED-DISPONIBLE');
    const id = products.disponible._id;
    expect(field(item, 'g:title')).toBe('Chaqueta "única" <denim>');
    expect(field(item, 'g:description')).toBe('Descripción de disponible');
    expect(field(item, 'g:link')).toBe(`${SITE}/prenda/${id}`);
    expect(field(item, 'g:image_link')).toBe(`${IMAGE_BASE}/products/foto-a`);
    expect(fields(item, 'g:additional_image_link')).toEqual([`${IMAGE_BASE}/products/foto-b`]);
    expect(field(item, 'g:availability')).toBe('in_stock');
    expect(field(item, 'g:price')).toBe(`150.50 ${CURRENCY}`);
    expect(field(item, 'g:condition')).toBe('used');
    expect(field(item, 'g:identifier_exists')).toBe('no');
    expect(field(item, 'g:size')).toBe('M');
    expect(field(item, 'g:product_type')).toBe(`${garmentType.nombre} > Estilo Feed > Colección Feed`);
  });

  it('marca agotada la prenda reservada vigente y disponible la de reserva vencida', () => {
    expect(field(items.get('VTZ-FEED-RESERVADA'), 'g:availability')).toBe('out_of_stock');
    expect(field(items.get('VTZ-FEED-VENCIDA'), 'g:availability')).toBe('in_stock');
  });

  it('publica el envío del bloque politicas_comerciales', () => {
    const shipping = items.get('VTZ-FEED-DISPONIBLE').getElementsByTagName('g:shipping')[0];
    expect(field(shipping, 'g:country')).toBe('BO');
    expect(field(shipping, 'g:price')).toBe(`15.00 ${CURRENCY}`);
    expect(field(shipping, 'g:min_handling_time')).toBe('0');
    expect(field(shipping, 'g:max_handling_time')).toBe('1');
    expect(field(shipping, 'g:min_transit_time')).toBe('1');
    expect(field(shipping, 'g:max_transit_time')).toBe('3');
  });
});

describe('JSON-LD de prenda con políticas comerciales', () => {
  it('agrega envío y devoluciones a la oferta', async () => {
    const res = await request(app).get(`/api/seo/render/prenda/${products.disponible._id}`);
    const document = new JSDOM(res.text).window.document;
    const product = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => JSON.parse(script.textContent))
      .find((data) => data['@type'] === 'Product');
    expect(product.offers.shippingDetails).toMatchObject({
      shippingRate: { value: 15, currency: CURRENCY },
      shippingDestination: { addressCountry: 'BO' },
    });
    expect(product.offers.hasMerchantReturnPolicy).toMatchObject({
      applicableCountry: 'BO',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
    });
  });
});

describe('políticas comerciales en /api/sitio y /api/admin/sitio', () => {
  const patchSite = (body) => request(app).patch('/api/admin/sitio').set('Authorization', `Bearer ${adminToken}`).send(body);

  it('las expone en la respuesta pública para el JSON-LD del frontend', async () => {
    const res = await request(app).get('/api/sitio');
    expect(res.body.bloques[MERCHANT_POLICIES_BLOCK]).toMatchObject({ envio: SHIPPING, devoluciones: RETURNS });
    expect(res.body.bloques.seo).not.toHaveProperty('envio');
  });

  it('el panel las edita, y null quita una política', async () => {
    const devoluciones = { pais: 'BO', categoria: 'no_permitidas', dias: null, metodo: null, cargo: null };
    const res = await patchSite({ politicas_comerciales: { envio: null, devoluciones } });
    expect(res.status).toBe(200);
    expect(res.body.bloques[MERCHANT_POLICIES_BLOCK]).toMatchObject({ envio: null, devoluciones });

    const restored = await patchSite({ politicas_comerciales: { envio: SHIPPING, devoluciones: RETURNS } });
    expect(restored.body.bloques[MERCHANT_POLICIES_BLOCK]).toMatchObject({ envio: SHIPPING, devoluciones: RETURNS });
  });

  it('sin sesión responde 401 y no toca las políticas', async () => {
    const res = await request(app).patch('/api/admin/sitio').send({ politicas_comerciales: { envio: null } });
    expect(res.status).toBe(401);
    const stored = await SiteContent.findOne({ bloque: MERCHANT_POLICIES_BLOCK }).lean();
    expect(stored).toMatchObject({ envio: SHIPPING, devoluciones: RETURNS });
  });

  it('con un rol que no es admin responde 403 y no toca las políticas', async () => {
    const res = await request(app)
      .patch('/api/admin/sitio')
      .set('Authorization', `Bearer ${curatorToken}`)
      .send({ politicas_comerciales: { envio: null } });
    expect(res.status).toBe(403);
    const stored = await SiteContent.findOne({ bloque: MERCHANT_POLICIES_BLOCK }).lean();
    expect(stored).toMatchObject({ envio: SHIPPING, devoluciones: RETURNS });
  });

  it.each([
    ['categoría fuera del catálogo', { devoluciones: { ...RETURNS, categoria: 'canje' } }],
    ['plazo limitado sin días', { devoluciones: { ...RETURNS, dias: null } }],
    ['país que no es ISO 3166-1 alfa-2', { envio: { ...SHIPPING, pais: 'Bolivia' } }],
    ['costo de envío negativo', { envio: { ...SHIPPING, costo: -1 } }],
    ['días de tránsito al revés', { envio: { ...SHIPPING, dias_transito: { min: 4, max: 2 } } }],
  ])('rechaza con 422: %s', async (_case, politicas) => {
    const res = await patchSite({ politicas_comerciales: politicas });
    expect(res.status).toBe(422);
    const stored = await SiteContent.findOne({ bloque: MERCHANT_POLICIES_BLOCK }).lean();
    expect(stored).toMatchObject({ envio: SHIPPING, devoluciones: RETURNS });
  });
});

describe('IndexNow sin INDEXNOW_KEY', () => {
  it('no hace ninguna petición', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await IndexNowService.notifyProductsChanged([products.disponible._id]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
