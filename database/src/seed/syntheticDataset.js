import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { BSON } from 'mongodb';
import mongoose from 'mongoose';
import { ROLES } from '../lib/constants.js';
import { assertNotProduction } from '../lib/env.js';
import { idsBy, insertMissing, prepareAll } from '../lib/upsert.js';
import { Customer } from '../models/customer.js';
import { Order } from '../models/order.js';
import { Product } from '../models/product.js';
import { Coleccion, GarmentType, Style } from '../models/taxonomy.js';
import { User } from '../models/user.js';
import { hashSeedPassword } from './seedDatabase.js';

/**
 * El dataset 01_sintetico_vintagitozzz usa el esquema v1.1. Su flujo de pedidos tiene un paso de envío
 * que el repo no modela: un pedido en envío ya está pagado (TRD v1.4 §3).
 */
const DATASET_ORDER_STATES = {
  pendiente_whatsapp: 'pendiente',
  pago_verificado: 'pagado',
  en_envio: 'pagado',
  entregado: 'entregado',
  cancelado: 'cancelado',
};
const DATASET_PAYMENT_STATE = 'pago_verificado';
const DATASET_STOCK_STATES = { vendido: 'vendida', reservado: 'reservada', disponible: 'disponible' };
const DATASET_FILES = ['styles', 'garment_types', 'collections_ropa', 'products', 'users', 'orders'];

// Los SKU del dataset (VTZ-0001…) chocan con los del catálogo semilla y con el próximo SKU del panel.
const SYNTHETIC_SKU_PREFIX = 'SIN-';
const SYNTHETIC_CONSENT_VERSION = 'sintetico';
const SYNTHETIC = { sintetico: true };
const SYNTHETIC_MODELS = [Order, Product, Customer, User, Coleccion, Style, GarmentType];

const markSynthetic = (docs) => docs.map((doc) => ({ ...doc, ...SYNTHETIC }));
const withDatasetId = (prepared, source) => prepared.map((doc, index) => ({ ...doc, _id: source[index]._id }));
const assertTargetDatabase = () => assertNotProduction(mongoose.connection.name);

async function readNdjson(datasetDir, name) {
  const text = await readFile(path.join(datasetDir, 'mongo', `${name}.ndjson`), 'utf8');
  return text
    .split('\n')
    .filter(Boolean)
    .map((line) => BSON.EJSON.parse(line));
}

async function readDataset(datasetDir) {
  const contents = await Promise.all(DATASET_FILES.map((name) => readNdjson(datasetDir, name)));
  return Object.fromEntries(DATASET_FILES.map((name, index) => [name, contents[index]]));
}

/** Inserta por slug lo que falta y devuelve el mapa _id del dataset → _id en la base. */
async function seedTaxonomy(Model, docs, toDoc) {
  await insertMissing(Model.collection, ['slug'], markSynthetic(await prepareAll(Model, docs.map(toDoc))));
  const idsBySlug = await idsBy(Model.collection, 'slug');
  return new Map(docs.map((doc) => [String(doc._id), idsBySlug.get(doc.slug)]));
}

const datasetStyleId = (product) => String(product.estilo_ids[0]);
const collectionKey = (product) => `${product.coleccion_id}|${datasetStyleId(product)}`;

/** D-04: una colección tiene un solo estilo, así que cada par colección × estilo del dataset es una colección. */
async function seedCollections({ collections_ropa: collections, styles, products }, styleIds) {
  const collectionsById = new Map(collections.map((collection) => [String(collection._id), collection]));
  const stylesById = new Map(styles.map((style) => [String(style._id), style]));
  const pairs = new Map(products.map((product) => [collectionKey(product), product]));
  const docs = [...pairs.entries()].map(([key, product]) => {
    const collection = collectionsById.get(String(product.coleccion_id));
    const style = stylesById.get(datasetStyleId(product));
    return {
      _id: key,
      nombre: `${collection.nombre} · ${style.nombre}`,
      slug: `${collection.slug}-${style.slug}`,
      estilo_id: styleIds.get(datasetStyleId(product)),
      descripcion: collection.descripcion,
      fecha_lanzamiento: collection.fecha_lanzamiento,
      orden: collection.orden,
      activa: false,
    };
  });
  return seedTaxonomy(Coleccion, docs, ({ _id: _key, ...doc }) => doc);
}

async function seedTaxonomies(dataset) {
  const [styleIds, typeIds] = await Promise.all([
    seedTaxonomy(Style, dataset.styles, ({ nombre, slug, descripcion, orden }) => ({ nombre, slug, descripcion, orden, activo: false })),
    seedTaxonomy(GarmentType, dataset.garment_types, ({ nombre, slug, orden }) => ({ nombre, slug, orden })),
  ]);
  const collectionIds = await seedCollections(dataset, styleIds);
  return { styleIds, typeIds, collectionIds };
}

const syntheticSku = (sku) => `${SYNTHETIC_SKU_PREFIX}${sku}`;

function toProduct(product, { styleIds, typeIds, collectionIds }) {
  const sku = syntheticSku(product.sku);
  return {
    ...product,
    sku,
    slug: sku.toLowerCase(),
    coleccion_id: collectionIds.get(collectionKey(product)),
    estilo_id: styleIds.get(datasetStyleId(product)),
    tipo_id: typeIds.get(String(product.tipo_id)),
    estado_stock: DATASET_STOCK_STATES[product.estado_stock],
    estado_publicacion: 'publicada',
    destacado: null,
    // Las rutas de imagen del dataset no existen en el almacenamiento de medios.
    imagenes: [],
  };
}

async function seedProducts(products, taxonomyIds) {
  const prepared = await prepareAll(Product, products.map((product) => toProduct(product, taxonomyIds)));
  await insertMissing(Product.collection, ['_id'], markSynthetic(withDatasetId(prepared, products)));
}

const toCustomer = (user) => ({
  nombre: user.nombre,
  telefono: user.telefono_whatsapp,
  consentimiento: {
    aceptado: Boolean(user.consentimiento),
    fecha: user.consentimiento_fecha ?? user.createdAt,
    version_aviso: SYNTHETIC_CONSENT_VERSION,
  },
  origen_utm: user.origen_utm ?? null,
  createdAt: user.createdAt,
});

async function seedCustomers(customers) {
  const prepared = await prepareAll(Customer, customers.map(toCustomer));
  await insertMissing(Customer.collection, ['_id'], markSynthetic(withDatasetId(prepared, customers)));
}

async function seedStaff(staff) {
  if (!staff.length) return;
  const password_hash = await hashSeedPassword();
  const docs = staff.map(({ nombre, email, rol }) => ({ nombre, email, rol, password_hash }));
  await insertMissing(User.collection, ['email'], markSynthetic(await prepareAll(User, docs)));
}

const dropRepeatedStates = (history) => history.filter((change, index) => change.estado !== history[index - 1]?.estado);

function toOrderItem(item, product) {
  return {
    product_id: item.product_id,
    titulo: item.titulo,
    sku: syntheticSku(item.sku),
    talla: product?.talla_etiqueta ?? null,
    precio_unitario: item.precio_unitario,
    costo_unitario: product?.costo ?? null,
  };
}

function toOrder(order, productsById) {
  const history = order.historial_estados.map((change) => ({ ...change, estado: DATASET_ORDER_STATES[change.estado] }));
  const payment = order.historial_estados.find((change) => change.estado === DATASET_PAYMENT_STATE);
  return {
    ...order,
    items: order.items.map((item) => toOrderItem(item, productsById.get(String(item.product_id)))),
    estado_flujo: DATASET_ORDER_STATES[order.estado_flujo],
    historial_estados: dropRepeatedStates(history),
    fecha_pago: payment?.fecha ?? null,
    origen: 'web',
    mensaje_whatsapp: order.mensaje_whatsapp_generado,
  };
}

async function seedOrders(orders, products) {
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const prepared = await prepareAll(Order, orders.map((order) => toOrder(order, productsById)));
  await insertMissing(Order.collection, ['_id'], markSynthetic(withDatasetId(prepared, orders)));
}

/**
 * Carga el dataset sintético (carpeta con `mongo/*.ndjson`) en la base conectada, validado con los
 * modelos y marcado `sintetico: true`. Es idempotente: lo que ya existe no se toca.
 */
export async function seedSyntheticDataset(datasetDir) {
  assertTargetDatabase();
  const dataset = await readDataset(datasetDir);
  const staffRoles = new Set(ROLES);
  const taxonomyIds = await seedTaxonomies(dataset);
  await seedProducts(dataset.products, taxonomyIds);
  await seedCustomers(dataset.users.filter((user) => !staffRoles.has(user.rol)));
  await seedStaff(dataset.users.filter((user) => staffRoles.has(user.rol)));
  await seedOrders(dataset.orders, dataset.products);
}

/**
 * Borra todo lo marcado `sintetico: true` y deja el seed del catálogo como estaba. Va por la colección
 * nativa porque `sintetico` no está en los modelos y strictQuery lo quitaría del filtro: borraría todo.
 */
export async function removeSyntheticData() {
  assertTargetDatabase();
  for (const Model of SYNTHETIC_MODELS) await Model.collection.deleteMany(SYNTHETIC);
}
