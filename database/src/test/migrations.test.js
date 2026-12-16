import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import site from '../../../seed/site.json' with { type: 'json' };
import { migrations, startMemoryDb } from './memoryDb';
import { INDEXES } from '../../migrations/20261123120000-crear-colecciones-e-indices';
import { EXPENSES_INDEX } from '../../migrations/20261123190000-indice-gastos-de-documentos';
import * as collectionBanners from '../../migrations/20261124120000-portadas-de-colecciones';
import * as schemaValidators from '../../migrations/20261130120000-validadores-de-esquema';
import * as merchantPolicies from '../../migrations/20261201120000-politicas-comerciales';
import * as socialCaptures from '../../migrations/20261202120000-capturas-de-perfiles-sociales';
import * as y2kCollection from '../../migrations/20261203120000-coleccion-y2k-en-portada';
import * as productCost from '../../migrations/20261204120000-costo-de-compra-en-productos';
import * as y2kProducts from '../../migrations/20261208120000-prendas-en-coleccion-y2k';
import * as removeY2k from '../../migrations/20261212120000-quitar-y2k-del-sitio-publico';
import * as latestPosts from '../../migrations/20261212130000-capturas-de-ultima-publicacion';
import * as curatedCollections from '../../migrations/20261215120000-ocho-prendas-por-coleccion';
import * as removeShorts from '../../migrations/20261215130000-quitar-filtro-shorts';
import * as manualOrders from '../../migrations/20261216120000-origen-manual-en-pedidos';
import { seedCatalog } from '../seed/seedDatabase';

let memory;
beforeAll(async () => {
  memory = await startMemoryDb();
});
afterAll(() => memory.stop());

const indexNames = async (name) => (await memory.db.collection(name).indexes()).map((index) => index.name).sort();

describe('migraciones (TRD v1.4 §8)', () => {
  it('crea todas las colecciones con sus índices', async () => {
    const collections = (await memory.db.listCollections().toArray()).map(({ name }) => name);
    expect(collections).toEqual(expect.arrayContaining(Object.keys(INDEXES)));
    const expected = { ...INDEXES, documents: [...INDEXES.documents, EXPENSES_INDEX], orders: [...INDEXES.orders, manualOrders.MANUAL_SALE_INDEX] };
    for (const [name, indexes] of Object.entries(expected)) {
      expect(await indexNames(name)).toEqual(['_id_', ...indexes.map((index) => index.name)].sort());
    }
  });

  it('se pueden correr otra vez sin errores ni duplicados', async () => {
    for (const migration of migrations) await migration.up(memory.db);
    expect(await memory.db.collection('styles').countDocuments()).toBe(catalog.estilos.length);
    expect(await memory.db.collection('garment_types').countDocuments()).toBe(catalog.tipos.length);
  });

  it('cuelga cada colección de su estilo', async () => {
    const style = await memory.db.collection('styles').findOne({ slug: 'old-money' });
    const collection = await memory.db.collection('collections').findOne({ slug: 'old-money' });
    expect(collection.estilo_id).toEqual(style._id);
  });

  // Pedido del responsable (24/11/2026): la foto del banner de cada colección es la de su wireframe.
  it('da a cada colección la portada de seed/catalog.json sin pisar la que cambió el panel', async () => {
    const collections = memory.db.collection('collections');
    const seeded = catalog.estilos.flatMap((style) => style.colecciones).filter((collection) => collection.portada);
    expect(seeded.length).toBeGreaterThan(0);
    for (const { slug, portada } of seeded) expect((await collections.findOne({ slug })).portada).toBe(portada);

    const [edited, ...untouched] = seeded;
    await collections.updateOne({ slug: edited.slug }, { $set: { portada: 'collections/subida-desde-el-panel' } });
    await collectionBanners.down(memory.db);
    expect((await collections.findOne({ slug: edited.slug })).portada).toBe('collections/subida-desde-el-panel');
    for (const { slug } of untouched) expect((await collections.findOne({ slug })).portada).toBeNull();
    await collectionBanners.up(memory.db);
    expect((await collections.findOne({ slug: edited.slug })).portada).toBe('collections/subida-desde-el-panel');
    for (const { slug, portada } of untouched) expect((await collections.findOne({ slug })).portada).toBe(portada);
  });

  // Pedido del usuario (15/12/2026, cambio 55): cada colección muestra las 8 prendas de su wireframe corregido.
  it('da a cada colección la lista de prendas de seed/catalog.json sin pisar otra, y down la vacía', async () => {
    const collections = memory.db.collection('collections');
    const garmentsOf = async (slug) => (await collections.findOne({ slug })).prendas;
    const curated = catalog.estilos.flatMap((style) => style.colecciones).filter((collection) => collection.prendas);
    expect(curated.length).toBeGreaterThan(0);
    for (const { slug, prendas } of curated) expect(await garmentsOf(slug)).toEqual(prendas);

    const [edited, ...untouched] = curated;
    const otherList = ['VTZ-9999'];
    await collections.updateOne({ slug: edited.slug }, { $set: { prendas: otherList } });
    await curatedCollections.down(memory.db);
    expect(await garmentsOf(edited.slug)).toEqual(otherList);
    for (const { slug } of untouched) expect(await garmentsOf(slug)).toEqual([]);

    await curatedCollections.up(memory.db);
    await curatedCollections.up(memory.db);
    expect(await garmentsOf(edited.slug)).toEqual(otherList);
    for (const { slug, prendas } of untouched) expect(await garmentsOf(slug)).toEqual(prendas);

    await collections.updateOne({ slug: edited.slug }, { $set: { prendas: edited.prendas } });
  });

  it('no deja que dos pedidos web repitan la Idempotency-Key, pero sí varias ventas importadas sin clave', async () => {
    const orders = memory.db.collection('orders');
    await orders.insertMany([
      { codigo_orden: 'IMP-1', total: 0 },
      { codigo_orden: 'IMP-2', total: 0 },
      { codigo_orden: 'WEB-1', total: 0, idempotency_key: 'clave' },
    ]);
    await expect(orders.insertOne({ codigo_orden: 'WEB-2', total: 0, idempotency_key: 'clave' })).rejects.toThrow(/duplicate key/);
  });

  it('valida en la base los campos requeridos y los estados del TRD §3, y down lo revierte', async () => {
    const products = memory.db.collection('products');
    const orders = memory.db.collection('orders');
    const invalidStock = { sku: 'VAL-1', estado_stock: 'regalada' };
    await expect(products.insertOne(invalidStock)).rejects.toThrow(/Document failed validation/);
    await expect(orders.insertOne({ codigo_orden: 'VAL-2' })).rejects.toThrow(/Document failed validation/);
    await expect(orders.insertOne({ codigo_orden: 'VAL-3', total: 0, estado_flujo: 'en_envio' })).rejects.toThrow(
      /Document failed validation/,
    );

    await schemaValidators.down(memory.db);
    await products.insertOne(invalidStock);
    await products.deleteOne({ sku: invalidStock.sku });
    await schemaValidators.up(memory.db);
    await expect(products.insertOne(invalidStock)).rejects.toThrow(/Document failed validation/);
  });

  it('valida en la base el envío y las devoluciones del bloque de políticas comerciales, y down lo revierte', async () => {
    const siteContent = memory.db.collection('site_content');
    const shipping = { pais: 'BO', costo: 15, dias_preparacion: { min: 0, max: 1 }, dias_transito: { min: 1, max: 3 } };
    const invalidReturns = { bloque: 'politicas-invalidas', devoluciones: { pais: 'BO', categoria: 'canje' } };
    await siteContent.insertOne({ bloque: 'politicas-validas', envio: shipping, devoluciones: null });
    await expect(siteContent.insertOne(invalidReturns)).rejects.toThrow(/Document failed validation/);
    await expect(siteContent.insertOne({ bloque: 'envio-invalido', envio: { ...shipping, pais: 'Bolivia' } })).rejects.toThrow(
      /Document failed validation/,
    );

    await merchantPolicies.down(memory.db);
    await siteContent.insertOne(invalidReturns);
    await siteContent.deleteOne({ bloque: invalidReturns.bloque });
    await merchantPolicies.up(memory.db);
    await expect(siteContent.insertOne(invalidReturns)).rejects.toThrow(/Document failed validation/);
  });

  // «01 · Home — MÓVIL» (29/11/2026): cada tarjeta de «¡Nuestras Redes!» muestra la captura de su perfil.
  it('da a los perfiles del seed su captura sin pisar la que cargó el panel ni tocar otros perfiles, y down la quita', async () => {
    const links = memory.db.collection('social_links');
    const [instagram, tiktok] = site.perfiles;
    const panelCapture = { cloudinary_public_id: 'site/subida-desde-el-panel', texto_alternativo: 'Captura subida desde el panel' };
    const otherUrl = 'https://www.instagram.com/otra-cuenta';
    await links.insertMany([
      { plataforma: instagram.plataforma, usuario: instagram.usuario, url: instagram.url },
      { plataforma: tiktok.plataforma, usuario: tiktok.usuario, url: tiktok.url, captura: panelCapture },
      { plataforma: 'instagram', usuario: 'otra-cuenta', url: otherUrl },
    ]);
    const captureOf = async (url) => (await links.findOne({ url })).captura;

    await socialCaptures.up(memory.db);
    expect(await captureOf(instagram.url)).toEqual(socialCaptures.PROFILE_CAPTURES[instagram.plataforma]);
    expect(await captureOf(tiktok.url)).toEqual(panelCapture);
    expect(await captureOf(otherUrl)).toBeUndefined();

    await socialCaptures.down(memory.db);
    expect(await captureOf(instagram.url)).toBeNull();
    expect(await captureOf(tiktok.url)).toEqual(panelCapture);
    await links.deleteMany({});
  });
  // Corrección del 12/12/2026: la tarjeta de «Nuestras Redes» muestra la última publicación en vez del perfil.
  it('cambia la captura de perfil del seed por la última publicación sin pisar la del panel ni otros perfiles, y down la devuelve', async () => {
    const links = memory.db.collection('social_links');
    const [instagram, tiktok] = site.perfiles;
    const panelCapture = { cloudinary_public_id: 'site/subida-desde-el-panel', texto_alternativo: 'Captura subida desde el panel' };
    const otherUrl = 'https://www.instagram.com/otra-cuenta';
    const instagramProfileCapture = socialCaptures.PROFILE_CAPTURES[instagram.plataforma];
    await links.insertMany([
      { plataforma: instagram.plataforma, usuario: instagram.usuario, url: instagram.url, captura: instagramProfileCapture },
      { plataforma: tiktok.plataforma, usuario: tiktok.usuario, url: tiktok.url, captura: panelCapture },
      { plataforma: 'instagram', usuario: 'otra-cuenta', url: otherUrl, captura: instagramProfileCapture },
    ]);
    const captureOf = async (url) => (await links.findOne({ url })).captura;

    await latestPosts.up(memory.db);
    expect(instagram.captura.cloudinary_public_id).toBe('site/social-instagram-post');
    expect(await captureOf(instagram.url)).toEqual(instagram.captura);
    expect(await captureOf(tiktok.url)).toEqual(panelCapture);
    expect(await captureOf(otherUrl)).toEqual(instagramProfileCapture);

    await latestPosts.down(memory.db);
    expect(await captureOf(instagram.url)).toEqual(instagramProfileCapture);
    expect(await captureOf(tiktok.url)).toEqual(panelCapture);
    await links.deleteMany({});
  });
  it('down de 20261202 quita las capturas de perfil aunque el seed ya tenga la última publicación, solo o tras 20261212', async () => {
    const links = memory.db.collection('social_links');
    const insertSeededProfiles = () => links.insertMany(site.perfiles.map(({ plataforma, usuario, url }) => ({ plataforma, usuario, url })));
    const captures = async () => (await links.find({}).sort({ url: 1 }).toArray()).map((link) => link.captura);
    const nullCaptures = site.perfiles.map(() => null);

    await insertSeededProfiles();
    await socialCaptures.up(memory.db);
    await latestPosts.up(memory.db);
    await latestPosts.down(memory.db);
    await socialCaptures.down(memory.db);
    expect(await captures()).toEqual(nullCaptures);
    await links.deleteMany({});

    await insertSeededProfiles();
    await socialCaptures.up(memory.db);
    await socialCaptures.down(memory.db);
    expect(await captures()).toEqual(nullCaptures);
    await links.deleteMany({});
  });
  // Pedido del usuario (03/12/2026): Y2K deja de ser solo filtro del catálogo y tiene tarjeta y banner como las demás.
  it('suma la tarjeta y el banner de Y2K a las bases que ya cargaron la portada, sin pisar lo del panel, y down los quita', async () => {
    const siteContent = memory.db.collection('site_content');
    const collections = memory.db.collection('collections');
    // Cambio 50: Y2K ya no está en los seeds, así que la migración guarda su tarjeta y su banner.
    const { Y2K_CARD: y2kCard, Y2K_BANNER: y2kBanner } = y2kCollection;
    const previousCards = site.colecciones_portada;
    expect(previousCards.some((card) => card.estilo === 'y2k')).toBe(false);
    await siteContent.insertOne({ bloque: 'colecciones_portada', items: previousCards });
    await collections.updateOne({ slug: y2kBanner.slug }, { $set: { portada: null } });
    const storedCards = async () => (await siteContent.findOne({ bloque: 'colecciones_portada' })).items;

    await y2kCollection.up(memory.db);
    await y2kCollection.up(memory.db);
    expect(await storedCards()).toEqual([...previousCards, { ...y2kCard, orden: previousCards.length + 1 }]);
    expect((await collections.findOne({ slug: y2kBanner.slug })).portada).toBe(y2kBanner.portada);

    await y2kCollection.down(memory.db);
    expect(await storedCards()).toEqual(previousCards);
    expect((await collections.findOne({ slug: y2kBanner.slug })).portada).toBeNull();

    // La portada ya llena (otra colección creada en el panel ocupa el último lugar) no pasa del límite.
    const fullCards = [...previousCards, { estilo: 'western', cloudinary_public_id: 'site/subida-desde-el-panel', orden: 5, visible: true }];
    await siteContent.updateOne({ bloque: 'colecciones_portada' }, { $set: { items: fullCards } });
    await collections.updateOne({ slug: y2kBanner.slug }, { $set: { portada: 'collections/subida-desde-el-panel' } });
    await y2kCollection.up(memory.db);
    expect(await storedCards()).toEqual(fullCards);
    expect((await collections.findOne({ slug: y2kBanner.slug })).portada).toBe('collections/subida-desde-el-panel');
    await siteContent.deleteOne({ bloque: 'colecciones_portada' });
  });

  it('valida en la base el precio de compra (costo) de la prenda: número no negativo o null, y down lo revierte', async () => {
    const products = memory.db.collection('products');
    const { _id: coleccion_id, estilo_id } = await memory.db.collection('collections').findOne();
    const { _id: tipo_id } = await memory.db.collection('garment_types').findOne();
    const product = (sku, costo) => ({ sku, slug: sku.toLowerCase(), titulo: sku, coleccion_id, estilo_id, tipo_id, precio: 120, costo });
    // Otro test reaplica los validadores generales: en una base real esta migración corre después de ellos.
    await schemaValidators.up(memory.db);
    await productCost.up(memory.db);

    await products.insertMany([product('COSTO-NULO', null), product('COSTO-CERO', 0), product('COSTO-OK', 45)]);
    await expect(products.insertOne(product('COSTO-NEGATIVO', -5))).rejects.toThrow(/Document failed validation/);
    await expect(products.insertOne(product('COSTO-TEXTO', '45'))).rejects.toThrow(/Document failed validation/);

    await productCost.down(memory.db);
    await products.insertOne(product('COSTO-NEGATIVO', -5));
    await expect(products.insertOne({ sku: 'SIN-REQUERIDOS' })).rejects.toThrow(/Document failed validation/);
    await products.deleteOne({ sku: 'COSTO-NEGATIVO' });

    await productCost.up(memory.db);
    await productCost.up(memory.db);
    await expect(products.insertOne(product('COSTO-NEGATIVO', -5))).rejects.toThrow(/Document failed validation/);
    await products.deleteMany({ sku: /^COSTO-/ });
  });

  // Pedido del usuario (08/12/2026, cambio 47; revertido por el cambio 50): las bases sembradas antes llevan prendas a Y2K.
  it('lleva a Y2K las prendas que estaban en otro estilo sin pisar lo del panel, y down las devuelve', async () => {
    await seedCatalog();
    const products = memory.db.collection('products');
    const placeIn = async (slug) => {
      const { _id: coleccion_id, estilo_id } = await memory.db.collection('collections').findOne({ slug });
      return { coleccion_id, estilo_id };
    };
    const placeBySku = async () =>
      Object.fromEntries((await products.find().toArray()).map(({ sku, coleccion_id, estilo_id }) => [sku, { coleccion_id, estilo_id }]));
    const movedEntries = Object.entries(y2kProducts.PREVIOUS_COLLECTION_BY_SKU);
    for (const [sku, slug] of movedEntries) await products.updateOne({ sku }, { $set: await placeIn(slug) });
    const [[panelSku]] = movedEntries;
    await products.updateOne({ sku: panelSku }, { $set: await placeIn('vintage') });
    const seededBefore = await placeBySku();
    const y2k = await placeIn('y2k');

    await y2kProducts.up(memory.db);
    await y2kProducts.up(memory.db);
    const movedToY2k = movedEntries.filter(([sku]) => sku !== panelSku).map(([sku]) => [sku, y2k]);
    expect(await placeBySku()).toEqual({ ...seededBefore, ...Object.fromEntries(movedToY2k) });

    await y2kProducts.down(memory.db);
    expect(await placeBySku()).toEqual(seededBefore);

    // Si el panel renombró la colección anterior, sus prendas no se mueven: el filtro no queda solo por SKU.
    const collections = memory.db.collection('collections');
    await collections.updateOne({ slug: 'streetwear' }, { $set: { slug: 'streetwear-renombrada' } });
    await y2kProducts.up(memory.db);
    const streetwearSkus = movedEntries.filter(([, slug]) => slug === 'streetwear').map(([sku]) => sku);
    const afterRename = await placeBySku();
    expect(streetwearSkus.length).toBeGreaterThan(0);
    for (const sku of streetwearSkus) expect(afterRename[sku]).toEqual(seededBefore[sku]);
    await y2kProducts.down(memory.db);
    await collections.updateOne({ slug: 'streetwear-renombrada' }, { $set: { slug: 'streetwear' } });
  });
  // Pedido del usuario (12/12/2026, cambio 50): Y2K sale del sitio público; el panel puede volver a activarlo.
  it('saca Y2K del sitio público sin pisar lo del panel y down lo deja como estaba tras los cambios 45 y 47', async () => {
    await seedCatalog();
    const products = memory.db.collection('products');
    const siteContent = memory.db.collection('site_content');
    const y2kStyle = () => memory.db.collection('styles').findOne({ slug: 'y2k' });
    const y2kCollectionDoc = () => memory.db.collection('collections').findOne({ slug: 'y2k' });
    const storedCards = async () => (await siteContent.findOne({ bloque: 'colecciones_portada' })).items;
    const skusIn = async (slug) => {
      const { _id } = await memory.db.collection('collections').findOne({ slug });
      return (await products.find({ coleccion_id: _id }, { projection: { sku: 1 } }).toArray()).map(({ sku }) => sku).sort();
    };
    const placeIn = async (slug) => {
      const { _id: coleccion_id, estilo_id } = await memory.db.collection('collections').findOne({ slug });
      return { coleccion_id, estilo_id };
    };
    // Otros tests movieron prendas: todas vuelven a donde las deja seed/catalog.json.
    for (const { sku, coleccion } of catalog.productos) await products.updateOne({ sku }, { $set: await placeIn(coleccion) });
    const movedSkus = Object.keys(y2kProducts.PREVIOUS_COLLECTION_BY_SKU);
    const seededY2kSkus = catalog.productos.filter((product) => product.estilo === 'y2k').map(({ sku }) => sku).sort();
    // seedCatalog ya cargó la portada del seed; el banner de Y2K vuelve a vacío, como lo deja el seed actual.
    await memory.db.collection('collections').updateOne({ slug: 'y2k' }, { $set: { portada: null } });
    expect(await storedCards()).toEqual(site.colecciones_portada);

    await removeY2k.down(memory.db);
    expect((await y2kStyle()).activo).toBe(true);
    expect((await y2kCollectionDoc()).activa).toBe(true);
    expect((await y2kCollectionDoc()).portada).toBe(y2kCollection.Y2K_BANNER.portada);
    expect((await storedCards()).map(({ estilo }) => estilo)).toContain('y2k');
    expect(await skusIn('y2k')).toEqual([...seededY2kSkus, ...movedSkus].sort());

    const [panelSku] = movedSkus;
    await products.updateOne({ sku: panelSku }, { $set: await placeIn('vintage') });

    await removeY2k.up(memory.db);
    await removeY2k.up(memory.db);
    expect((await y2kStyle()).activo).toBe(false);
    expect((await y2kCollectionDoc()).activa).toBe(false);
    expect((await y2kCollectionDoc()).portada).toBeNull();
    expect(await storedCards()).toEqual(site.colecciones_portada);
    expect(await skusIn('y2k')).toEqual(seededY2kSkus);
    expect(await skusIn('vintage')).toContain(panelSku);
    for (const [sku, slug] of Object.entries(y2kProducts.PREVIOUS_COLLECTION_BY_SKU)) {
      if (sku !== panelSku) expect(await skusIn(slug)).toContain(sku);
    }
  });

  // Pedido del 15/12/2026 (cambio 56): Shorts sale de Categorías y sus prendas pasan a Pantalones sin perderse.
  it('quita el tipo Shorts, pasa sus prendas a Pantalones y el down las devuelve', async () => {
    await seedCatalog();
    const types = memory.db.collection('garment_types');
    const products = memory.db.collection('products');
    const typeSlugOf = async (sku) => {
      const { tipo_id } = await products.findOne({ sku });
      return (await types.findOne({ _id: tipo_id })).slug;
    };
    const productCount = await products.countDocuments();

    await removeShorts.down(memory.db);
    const shorts = await types.findOne({ slug: 'shorts' });
    expect(shorts).not.toBeNull();
    for (const sku of removeShorts.SHORTS_SKUS) expect(await typeSlugOf(sku)).toBe('shorts');
    const { _id: styleId } = await memory.db.collection('styles').findOne();
    await memory.db.collection('forecasts').insertOne({
      fecha_entrenamiento: new Date(),
      origen: 'modelo',
      semanas_usadas: 4,
      predicciones: [
        { estilo_id: styleId, tipo_id: shorts._id, semana: new Date(), esperado: 1, minimo: 0, maximo: 2 },
        { estilo_id: styleId, tipo_id: (await types.findOne({ slug: 'pantalones' }))._id, semana: new Date(), esperado: 1, minimo: 0, maximo: 2 },
      ],
    });

    await removeShorts.up(memory.db);
    await removeShorts.up(memory.db);
    expect(await types.findOne({ slug: 'shorts' })).toBeNull();
    expect(await types.countDocuments()).toBe(catalog.tipos.length);
    for (const sku of removeShorts.SHORTS_SKUS) expect(await typeSlugOf(sku)).toBe('pantalones');
    expect(await products.countDocuments()).toBe(productCount);
    const [forecast] = await memory.db.collection('forecasts').find().toArray();
    expect(forecast.predicciones.map(({ tipo_id }) => String(tipo_id))).not.toContain(String(shorts._id));
    expect(forecast.predicciones).toHaveLength(1);
    await memory.db.collection('forecasts').deleteMany({});
  });

  // Pedido del usuario (16/12/2026): la venta marcada a mano en Inventario se guarda como pedido de origen manual.
  it('acepta pedidos de origen manual sin abrir otros orígenes, y down lo revierte', async () => {
    const orders = memory.db.collection('orders');
    const order = (codigo_orden, origen) => ({ codigo_orden, total: 100, estado_flujo: 'pagado', origen });

    await manualOrders.down(memory.db);
    expect(await indexNames('orders')).not.toContain(manualOrders.MANUAL_SALE_INDEX.name);
    await expect(orders.insertOne(order('ORD-MANUAL-1', 'manual'))).rejects.toThrow(/Document failed validation/);

    await manualOrders.up(memory.db);
    await manualOrders.up(memory.db);
    await orders.insertOne(order('ORD-MANUAL-1', 'manual'));
    await expect(orders.insertOne(order('ORD-OTRO-1', 'tienda'))).rejects.toThrow(/Document failed validation/);
    await expect(orders.insertOne({ origen: 'manual' })).rejects.toThrow(/Document failed validation/);
    await orders.deleteMany({ codigo_orden: /^ORD-MANUAL-/ });
    expect(await indexNames('orders')).toContain(manualOrders.MANUAL_SALE_INDEX.name);
  });
});
