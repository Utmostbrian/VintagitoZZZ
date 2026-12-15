import { createHash } from 'node:crypto';
import { Coleccion, GarmentType, Product, SiteContent, Style } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import { JSDOM } from 'jsdom';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from 'vitest';
import app from '../src/app.js';
import { TEST_ENV } from './setupEnv.js';

const SITE = TEST_ENV.SITE_URL;
const SECRET_COST = 98765;
const HOUR_MS = 60 * 60 * 1000;
const CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';
const SOCIAL_IMAGE = `https://res.cloudinary.com/${TEST_ENV.CLOUDINARY_CLOUD_NAME}/image/upload/w_1200,h_630,c_fill,f_auto,q_auto/${TEST_ENV.CLOUDINARY_FOLDER}/products/foto-a`;

let memoryDb;
let style;
let collection;
const products = {};

const parseHtml = (html) => new JSDOM(html).window.document;
const metaContent = (document, key) =>
  document.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content');
const jsonLd = (document) =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map((script) => JSON.parse(script.textContent));
const ofType = (document, type) => jsonLd(document).find((data) => data['@type'] === type);

function expectNoPrivateData(body) {
  expect(body).not.toContain('costo');
  expect(body).not.toContain(String(SECRET_COST));
  expect(body).not.toContain('telefono');
  expect(body).not.toContain(TEST_ENV.WHATSAPP_BUSINESS_PHONE);
}

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  const garmentType = await GarmentType.findOne();
  await SiteContent.create([
    { bloque: 'seo', titulo: 'Tienda Sintética', texto: 'Ropa usada sintética para pruebas' },
    { bloque: 'portada', cloudinary_public_id: 'site/portada-test', texto_alternativo: 'Portada sintética' },
  ]);
  style = await Style.create({ nombre: 'Estilo SEO', slug: 'estilo-seo', slugs_previos: ['estilo-viejo'], descripcion: 'Estilo de prueba', orden: 90 });
  await Style.create({ nombre: 'Estilo Oculto', slug: 'estilo-oculto', activo: false, orden: 91 });
  collection = await Coleccion.create({ nombre: 'Colección SEO', slug: 'coleccion-seo', slugs_previos: ['coleccion-vieja'], estilo_id: style._id });

  const futuro = new Date(Date.now() + HOUR_MS);
  const pasado = new Date(Date.now() - HOUR_MS);
  const make = (key, overrides = {}) =>
    Product.create({
      sku: `VTZ-SEO-${key.toUpperCase()}`,
      slug: `seo-${key}`,
      titulo: `Prenda ${key}`,
      descripcion: `Descripción de ${key}`,
      precio: 150.5,
      costo: SECRET_COST,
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
    make('vendida', { estado_stock: 'vendida' }),
    ...['r1', 'r2', 'r3', 'r4', 'r5'].map((key) => make(key)),
    make('reservada', { estado_stock: 'reservada', reservado_hasta: futuro }),
    make('vencida', { estado_stock: 'reservada', reservado_hasta: pasado }),
    make('borrador', { estado_publicacion: 'borrador' }),
    make('programada', { estado_publicacion: 'programada', publicar_en: futuro }),
  ]);
});

afterAll(async () => {
  await memoryDb?.stop();
});

describe('GET /api/seo/render/prenda/:id', () => {
  it('pre-renderiza una prenda disponible con Open Graph, Twitter, Product+Offer y migas, sin datos privados', async () => {
    const res = await request(app).get(`/api/seo/render/prenda/${products.disponible._id}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^text\/html/);
    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    expectNoPrivateData(res.text);
    expect(res.text).not.toContain('<denim>');

    const document = parseHtml(res.text);
    const url = `${SITE}/prenda/${products.disponible._id}`;
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelector('h1').textContent).toBe('Chaqueta "única" <denim>');
    expect(document.title).toBe('Chaqueta "única" <denim> | Tienda Sintética');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(url);
    expect(metaContent(document, 'description')).toBe('Descripción de disponible');
    expect(metaContent(document, 'og:type')).toBe('product');
    expect(metaContent(document, 'og:url')).toBe(url);
    expect(metaContent(document, 'og:image')).toBe(SOCIAL_IMAGE);
    expect(metaContent(document, 'og:image:width')).toBe('1200');
    expect(metaContent(document, 'og:image:height')).toBe('630');
    expect(metaContent(document, 'twitter:card')).toBe('summary_large_image');
    expect(document.querySelector('img').getAttribute('alt')).toBe('Chaqueta "única" <denim>');

    const product = ofType(document, 'Product');
    expect(product).toMatchObject({ name: 'Chaqueta "única" <denim>', sku: 'VTZ-SEO-DISPONIBLE', url });
    expect(product.offers).toMatchObject({
      price: 150.5,
      priceCurrency: TEST_ENV.CURRENCY_CODE,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/UsedCondition',
    });
    // Sin el bloque politicas_comerciales no se inventan envío ni devoluciones.
    expect(product.offers).not.toHaveProperty('shippingDetails');
    expect(product.offers).not.toHaveProperty('hasMerchantReturnPolicy');
    expect(ofType(document, 'BreadcrumbList').itemListElement.map(({ name }) => name))
      .toEqual(['Tienda Sintética', 'Estilo SEO', 'Colección SEO', 'Chaqueta "única" <denim>']);
  });

  // Cambio 50: Y2K quedó inactivo con prendas a la venta; sus migas no llevan a un catálogo que ya no existe.
  it('quita de las migas el estilo y la colección inactivos de la prenda', async () => {
    const hiddenStyle = await Style.findOne({ slug: 'estilo-oculto' });
    const hiddenCollection = await Coleccion.create({ nombre: 'Colección Oculta', slug: 'coleccion-oculta', activa: false, estilo_id: hiddenStyle._id });
    const hidden = await Product.create({
      sku: 'VTZ-SEO-OCULTA', slug: 'seo-oculta', titulo: 'Prenda oculta', precio: 10, imagenes: ['products/foto-a'],
      estilo_id: hiddenStyle._id,
      coleccion_id: hiddenCollection._id,
      tipo_id: products.disponible.tipo_id,
      estado_publicacion: 'publicada',
    });
    onTestFinished(() =>
      Promise.all([Product.deleteOne({ _id: hidden._id }), Coleccion.deleteOne({ _id: hiddenCollection._id })]),
    );

    const res = await request(app).get(`/api/seo/render/prenda/${hidden._id}`);

    expect(res.status).toBe(200);
    expect(res.text).not.toContain('/catalogo/estilo-oculto');
    const document = parseHtml(res.text);
    expect(ofType(document, 'BreadcrumbList').itemListElement.map(({ name }) => name)).toEqual(['Tienda Sintética', 'Prenda oculta']);

    // Vendida, la página busca prendas parecidas: sin estilo ni colección visibles no sugiere ninguna.
    await Product.updateOne({ _id: hidden._id }, { $set: { estado_stock: 'vendida' } });
    const sold = await request(app).get(`/api/seo/render/prenda/${hidden._id}`);
    expect(sold.status).toBe(200);
    expect(sold.text).not.toContain(`/prenda/${products.disponible._id}`);
  });

  it('redirige al humano a la URL pública con un script permitido por hash en la CSP y un enlace sin JS', async () => {
    const res = await request(app).get(`/api/seo/render/prenda/${products.disponible._id}`);
    const document = parseHtml(res.text);
    const script = [...document.querySelectorAll('script:not([type])')];

    expect(script).toHaveLength(1);
    const hash = createHash('sha256').update(script[0].textContent).digest('base64');
    expect(res.headers['content-security-policy']).toContain(`script-src 'sha256-${hash}'`);
    expect(script[0].textContent).toContain(`${SITE}/prenda/${products.disponible._id}`);
    expect(res.text).toMatch(new RegExp(`<noscript>.*href="${SITE}/prenda/${products.disponible._id}"`, 's'));
  });

  it('una prenda vendida responde 200 con OutOfStock y 4 enlaces a disponibles de la misma colección', async () => {
    const res = await request(app).get(`/api/seo/render/prenda/${products.vendida._id}`);

    expect(res.status).toBe(200);
    expectNoPrivateData(res.text);
    const document = parseHtml(res.text);
    expect(ofType(document, 'Product').offers.availability).toBe('https://schema.org/OutOfStock');

    const related = [...document.querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    const available = ['disponible', 'r1', 'r2', 'r3', 'r4', 'r5', 'vencida'].map((key) => `${SITE}/prenda/${products[key]._id}`);
    expect(related).toHaveLength(4);
    related.forEach((href) => expect(available).toContain(href));
  });

  it('si la colección no alcanza, completa los 4 enlaces con disponibles del mismo estilo sin repetir ni salir de él', async () => {
    const tipo_id = products.disponible.tipo_id;
    const smallCollection = await Coleccion.create({ nombre: 'Colección Chica', slug: 'coleccion-chica', estilo_id: style._id });
    const otherStyle = await Style.create({ nombre: 'Estilo Ajeno', slug: 'estilo-ajeno', orden: 93 });
    const otherCollection = await Coleccion.create({ nombre: 'Colección Ajena', slug: 'coleccion-ajena', estilo_id: otherStyle._id });
    const make = (key, overrides) => Product.create({
      sku: `VTZ-SEO-${key.toUpperCase()}`, slug: `seo-${key}`, titulo: `Prenda ${key}`, precio: 10, tipo_id,
      estilo_id: style._id, coleccion_id: smallCollection._id, estado_publicacion: 'publicada', ...overrides,
    });
    const sold = await make('chica-vendida', { estado_stock: 'vendida' });
    const sibling = await make('chica-disponible');
    // La más reciente de todas: aparecería primera si se perdiera el filtro por estilo.
    const foreign = await make('ajena', { estilo_id: otherStyle._id, coleccion_id: otherCollection._id });

    const res = await request(app).get(`/api/seo/render/prenda/${sold._id}`);

    const related = [...parseHtml(res.text).querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    const sameStyle = ['disponible', 'r1', 'r2', 'r3', 'r4', 'r5', 'vencida'].map((key) => `${SITE}/prenda/${products[key]._id}`);
    expect(related).toHaveLength(4);
    expect(new Set(related).size).toBe(4);
    expect(related[0]).toBe(`${SITE}/prenda/${sibling._id}`);
    related.slice(1).forEach((href) => expect(sameStyle).toContain(href));
    expect(related).not.toContain(`${SITE}/prenda/${foreign._id}`);
    expect(related).not.toContain(`${SITE}/prenda/${sold._id}`);
  });

  it('una reserva vigente no se anuncia en stock y una vencida sí', async () => {
    const [reservada, vencida] = await Promise.all(
      ['reservada', 'vencida'].map((key) => request(app).get(`/api/seo/render/prenda/${products[key]._id}`)),
    );

    expect(ofType(parseHtml(reservada.text), 'Product').offers.availability).toBe('https://schema.org/OutOfStock');
    expect(ofType(parseHtml(vencida.text), 'Product').offers.availability).toBe('https://schema.org/InStock');
  });

  it.each(['borrador', 'programada'])('una prenda %s responde 404 con noindex', async (key) => {
    const res = await request(app).get(`/api/seo/render/prenda/${products[key]._id}`);

    expect(res.status).toBe(404);
    expect(res.headers['x-robots-tag']).toBe('noindex');
    expect(metaContent(parseHtml(res.text), 'robots')).toBe('noindex');
    expect(res.text).not.toContain(`Prenda ${key}`);
  });

  it('un id que no es ObjectId responde 404 con noindex', async () => {
    const res = await request(app).get('/api/seo/render/prenda/no-es-un-id');

    expect(res.status).toBe(404);
    expect(res.headers['x-robots-tag']).toBe('noindex');
  });
});

describe('GET /api/seo/render/catalogo/:styleSlug/:collectionSlug?', () => {
  it('pre-renderiza el estilo con CollectionPage de sus prendas disponibles', async () => {
    const res = await request(app).get('/api/seo/render/catalogo/estilo-seo');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    const document = parseHtml(res.text);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelector('h1').textContent).toBe('Estilo SEO');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE}/catalogo/estilo-seo`);
    const listed = ofType(document, 'CollectionPage').mainEntity.itemListElement.map(({ url }) => url);
    expect(listed).toContain(`${SITE}/prenda/${products.disponible._id}`);
    expect(listed).not.toContain(`${SITE}/prenda/${products.vendida._id}`);
    expect(listed).not.toContain(`${SITE}/prenda/${products.borrador._id}`);
    expect(ofType(document, 'BreadcrumbList').itemListElement.map(({ name }) => name)).toEqual(['Tienda Sintética', 'Estilo SEO']);
  });

  it('pre-renderiza la colección dentro de su estilo', async () => {
    const res = await request(app).get('/api/seo/render/catalogo/estilo-seo/coleccion-seo');

    expect(res.status).toBe(200);
    const document = parseHtml(res.text);
    expect(document.querySelector('h1').textContent).toBe('Colección SEO');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE}/catalogo/estilo-seo/coleccion-seo`);
  });

  // Cambio 55: los bots ven las mismas prendas que la página, las de la lista de la colección y no todas las asignadas.
  it('una colección con lista pre-renderiza solo sus prendas disponibles, también en la página del estilo', async () => {
    const listedStyle = await Style.create({ nombre: 'Estilo Lista', slug: 'estilo-lista', orden: 92 });
    await Coleccion.create({
      nombre: 'Colección Lista', slug: 'coleccion-lista', estilo_id: listedStyle._id,
      prendas: [products.r1.sku, products.vencida.sku, products.vendida.sku],
    });
    const listedUrls = async (path) =>
      ofType(parseHtml((await request(app).get(path)).text), 'CollectionPage').mainEntity.itemListElement.map(({ url }) => url).sort();
    const expected = [products.r1, products.vencida].map(({ _id }) => `${SITE}/prenda/${_id}`).sort();

    expect(await listedUrls('/api/seo/render/catalogo/estilo-lista/coleccion-lista')).toEqual(expected);
    expect(await listedUrls('/api/seo/render/catalogo/estilo-lista')).toEqual(expected);
  });

  it('una portada local (/assets) se comparte sin declarar el tamaño 1200x630 que solo garantiza Cloudinary', async () => {
    await Coleccion.create({ nombre: 'Colección Local', slug: 'coleccion-local', estilo_id: style._id, portada: '/assets/collections/local.webp' });

    const res = await request(app).get('/api/seo/render/catalogo/estilo-seo/coleccion-local');

    expect(res.status).toBe(200);
    const document = parseHtml(res.text);
    expect(metaContent(document, 'og:image')).toBe(`${SITE}/assets/collections/local.webp`);
    expect(metaContent(document, 'twitter:image')).toBe(`${SITE}/assets/collections/local.webp`);
    expect(metaContent(document, 'og:image:width')).toBeUndefined();
    expect(metaContent(document, 'og:image:height')).toBeUndefined();
  });

  it.each([
    ['/catalogo/estilo-viejo', '/catalogo/estilo-seo'],
    ['/catalogo/estilo-seo/coleccion-vieja', '/catalogo/estilo-seo/coleccion-seo'],
    ['/catalogo/estilo-viejo/coleccion-vieja', '/catalogo/estilo-seo/coleccion-seo'],
  ])('un slug de slugs_previos (%s) redirige con 301 a la URL pública vigente', async (path, target) => {
    const res = await request(app).get(`/api/seo/render${path}`);

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe(`${SITE}${target}`);
  });

  it('una colección movida a otro estilo (D-04) redirige con 301 desde su URL anterior y no hacia un estilo inactivo', async () => {
    const destino = await Style.create({ nombre: 'Estilo Destino', slug: 'estilo-destino', orden: 92 });
    const movida = await Coleccion.create({ nombre: 'Colección Movida', slug: 'coleccion-movida', estilo_id: style._id });
    await Coleccion.updateOne({ _id: movida._id }, { estilo_id: destino._id });

    const res = await request(app).get('/api/seo/render/catalogo/estilo-seo/coleccion-movida');

    expect(res.status).toBe(301);
    expect(res.headers.location).toBe(`${SITE}/catalogo/estilo-destino/coleccion-movida`);

    await Style.updateOne({ _id: destino._id }, { activo: false });
    const hidden = await request(app).get('/api/seo/render/catalogo/estilo-seo/coleccion-movida');

    expect(hidden.status).toBe(404);
    expect(hidden.headers['x-robots-tag']).toBe('noindex');
  });

  it.each(['/catalogo/no-existe', '/catalogo/estilo-oculto', '/catalogo/estilo-seo/no-existe'])('%s responde 404 con noindex', async (path) => {
    const res = await request(app).get(`/api/seo/render${path}`);

    expect(res.status).toBe(404);
    expect(res.headers['x-robots-tag']).toBe('noindex');
  });
});

describe('GET /api/seo/render/landing', () => {
  it('pre-renderiza la portada con la marca de SiteContent, Organization y WebSite con búsqueda', async () => {
    const res = await request(app).get('/api/seo/render/landing');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe(CACHE_CONTROL);
    const document = parseHtml(res.text);
    expect(document.title).toBe('Tienda Sintética');
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(metaContent(document, 'description')).toBe('Ropa usada sintética para pruebas');
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE}/`);
    expect(metaContent(document, 'og:image')).toContain('/site/portada-test');
    expect(metaContent(document, 'og:image:alt')).toBe('Portada sintética');
    expect(ofType(document, 'Organization')).toMatchObject({ name: 'Tienda Sintética', url: `${SITE}/` });
    expect(ofType(document, 'WebSite').potentialAction.target.urlTemplate).toBe(`${SITE}/catalogo?q={search_term_string}`);
    const links = [...document.querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    expect(links).toContain(`${SITE}/catalogo/estilo-seo`);
    expect(links).not.toContain(`${SITE}/catalogo/estilo-oculto`);
  });
});

describe('GET /sitemap.xml', () => {
  let res;
  let document;

  beforeAll(async () => {
    res = await request(app).get('/sitemap.xml');
    document = new JSDOM(res.text, { contentType: 'application/xml' }).window.document;
  });

  const entry = (loc) => [...document.getElementsByTagName('url')]
    .find((url) => url.getElementsByTagName('loc')[0].textContent === loc);
  const field = (url, name) => url?.getElementsByTagName(name)[0]?.textContent;

  it('responde XML bien formado del protocolo sitemaps con la extensión de imágenes', () => {
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/xml/);
    expect(document.documentElement.tagName).toBe('urlset');
    expect(document.documentElement.getAttribute('xmlns')).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
    expect(document.documentElement.getAttribute('xmlns:image')).toBe('http://www.google.com/schemas/sitemap-image/1.1');
    expectNoPrivateData(res.text);
  });

  it('lista portada, estilos, colecciones y prendas con su prioridad', () => {
    const home = entry(`${SITE}/`);
    expect([field(home, 'priority'), field(home, 'changefreq')]).toEqual(['1.0', 'daily']);
    expect(field(entry(`${SITE}/catalogo/estilo-seo`), 'priority')).toBe('0.9');
    expect(field(entry(`${SITE}/catalogo/estilo-seo/coleccion-seo`), 'priority')).toBe('0.85');

    const product = entry(`${SITE}/prenda/${products.disponible._id}`);
    expect(field(product, 'priority')).toBe('0.8');
    expect(field(product, 'lastmod')).toBe(products.disponible.updatedAt.toISOString());
    expect([...product.getElementsByTagName('image:loc')].map((loc) => loc.textContent)).toEqual([
      `https://res.cloudinary.com/${TEST_ENV.CLOUDINARY_CLOUD_NAME}/image/upload/${TEST_ENV.CLOUDINARY_FOLDER}/products/foto-a`,
      `https://res.cloudinary.com/${TEST_ENV.CLOUDINARY_CLOUD_NAME}/image/upload/${TEST_ENV.CLOUDINARY_FOLDER}/products/foto-b`,
    ]);
  });

  it('excluye vendidas, reservas vigentes, borradores, programadas y estilos inactivos', () => {
    expect(entry(`${SITE}/prenda/${products.vencida._id}`)).toBeDefined();
    ['vendida', 'reservada', 'borrador', 'programada'].forEach((key) => {
      expect(entry(`${SITE}/prenda/${products[key]._id}`)).toBeUndefined();
    });
    expect(entry(`${SITE}/catalogo/estilo-oculto`)).toBeUndefined();
    expect(res.text).not.toContain('/admin');
  });

  it('sirve desde la caché en memoria mientras no vence', async () => {
    const nueva = await Product.create({
      sku: 'VTZ-SEO-NUEVA', slug: 'seo-nueva', titulo: 'Prenda nueva', precio: 10,
      estilo_id: style._id, coleccion_id: collection._id, tipo_id: products.disponible.tipo_id,
      estado_publicacion: 'publicada',
    });
    onTestFinished(() => Product.deleteOne({ _id: nueva._id }));

    const again = await request(app).get('/sitemap.xml');

    expect(again.text).toBe(res.text);
    expect(again.text).not.toContain(String(nueva._id));
  });
});

// Este archivo no crea el bloque politicas_comerciales ni pide el feed antes: la caché del feed arranca vacía.
describe('GET /api/seo/merchant-feed.xml sin el bloque politicas_comerciales', () => {
  it('publica las prendas sin g:shipping en vez de fallar', async () => {
    const res = await request(app).get('/api/seo/merchant-feed.xml');

    expect(res.status).toBe(200);
    const document = new JSDOM(res.text, { contentType: 'application/xml' }).window.document;
    const ids = [...document.getElementsByTagName('g:id')].map(({ textContent }) => textContent);
    expect(ids).toContain('VTZ-SEO-DISPONIBLE');
    expect(document.getElementsByTagName('g:shipping')).toHaveLength(0);
  });
});

describe('GET /indexnow-key.txt sin INDEXNOW_KEY', () => {
  it('no existe: IndexNow queda apagado', async () => {
    const res = await request(app).get('/indexnow-key.txt');
    expect(res.status).toBe(404);
  });
});
