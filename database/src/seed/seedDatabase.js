import catalog from '../../../seed/catalog.json' with { type: 'json' };
import costs from '../../../seed/costs.dev.json' with { type: 'json' };
import site from '../../../seed/site.json' with { type: 'json' };
import orders from '../../../seed/orders.dev.json' with { type: 'json' };
import users from '../../../seed/users.dev.json' with { type: 'json' };
import { RESERVED_ORDER_STATES, SOLD_ORDER_STATES } from '../lib/constants.js';
import { isProductionDatabase, readRequired } from '../lib/env.js';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../lib/passwordPolicy.js';
import { hashPassword } from '../lib/passwords.js';
import { idsBy, insertMissing, prepareAll } from '../lib/upsert.js';
import { Counter } from '../models/counter.js';
import { Customer } from '../models/customer.js';
import { Order } from '../models/order.js';
import { Product } from '../models/product.js';
import { SiteContent } from '../models/siteContent.js';
import { SocialLink, SocialPost } from '../models/social.js';
import { Coleccion, GarmentType, Style } from '../models/taxonomy.js';
import { User } from '../models/user.js';

// Fecha fija para que días hasta la venta y antigüedad den lo mismo en cada carga (pedidos desde octubre).
const SEED_PUBLISHED_AT = new Date('2026-10-01T12:00:00Z');

async function seedProducts(costBySku) {
  const [styleIds, collectionIds, typeIds] = await Promise.all([
    idsBy(Style.collection, 'slug'),
    idsBy(Coleccion.collection, 'slug'),
    idsBy(GarmentType.collection, 'slug'),
  ]);
  if (!styleIds.size) throw new Error('No hay estilos: corre npm run migrate antes del seed');
  const products = await prepareAll(
    Product,
    catalog.productos.map(({ estilo, coleccion, tipo, destacado, ...product }) => ({
      ...product,
      // El catálogo real no trae precio de compra: dev y staging usan el sintético de costs.dev.json.
      costo: costBySku[product.sku] ?? null,
      estilo_id: styleIds.get(estilo),
      coleccion_id: collectionIds.get(coleccion),
      tipo_id: typeIds.get(tipo),
      destacado: destacado && { desde: null, hasta: null, ...destacado },
      fecha_publicacion: product.estado_publicacion === 'publicada' ? SEED_PUBLISHED_AT : null,
    })),
  );
  await insertMissing(Product.collection, ['sku'], products);
}

async function seedOrders() {
  await insertMissing(Customer.collection, ['telefono'], await prepareAll(Customer, orders.clientes.map(({ id: _id, ...customer }) => customer)));
  const customerIds = await idsBy(Customer.collection, 'telefono');
  const phoneBySeedId = new Map(orders.clientes.map(({ id, telefono }) => [id, telefono]));
  const products = new Map(
    (await Product.find({}, { sku: 1, talla_etiqueta: 1, costo: 1 }).lean()).map((product) => [product.sku, product]),
  );

  const docs = await prepareAll(
    Order,
    orders.pedidos.map((order) => ({
      ...order,
      cliente_id: customerIds.get(phoneBySeedId.get(order.cliente_id)),
      items: order.items.map((item) => ({
        ...item,
        product_id: products.get(item.sku)?._id ?? null,
        talla: products.get(item.sku)?.talla_etiqueta ?? null,
        costo_unitario: products.get(item.sku)?.costo ?? null,
      })),
      historial_estados: [{ estado: order.estado_flujo, fecha: order.createdAt, actor: 'seed' }],
    })),
  );
  await insertMissing(Order.collection, ['codigo_orden'], docs);
  await applyOrderStock();
  await syncOrderCounter();
}

/** Deja cada prenda con el estado que implica su pedido, como el mock del frontend (mocks/db.js). */
async function applyOrderStock() {
  const placed = await Order.find({ estado_flujo: { $in: [...SOLD_ORDER_STATES, ...RESERVED_ORDER_STATES] } }).lean();
  await Product.bulkWrite(
    placed.flatMap((order) =>
      order.items
        .filter((item) => item.product_id)
        .map((item) => ({
          updateOne: {
            filter: { _id: item.product_id, estado_stock: 'disponible' },
            update: SOLD_ORDER_STATES.includes(order.estado_flujo)
              ? { $set: { estado_stock: 'vendida', fecha_venta: order.fecha_pago } }
              : { $set: { estado_stock: 'reservada', reservado_orden: order._id } },
          },
        })),
    ),
  );
}

/** El contador de la serie arranca después del último código cargado (ORD-2026-816 → 816). */
async function syncOrderCounter() {
  const bySeries = new Map();
  orders.pedidos.forEach(({ codigo_orden: code }) => {
    const [, year, number] = code.split('-');
    bySeries.set(`orden-${year}`, Math.max(bySeries.get(`orden-${year}`) ?? 0, Number(number)));
  });
  await Promise.all(
    [...bySeries].map(([series, seq]) => Counter.updateOne({ _id: series }, { $max: { seq } }, { upsert: true })),
  );
}

async function seedSite() {
  const { bloques, marcas, categorias_portada: categories, colecciones_portada: collections } = site;
  const blocks = [
    ...Object.entries(bloques).map(([bloque, content]) => ({ bloque, ...content })),
    { bloque: 'marcas', items: marcas },
    { bloque: 'categorias_portada', items: categories },
    { bloque: 'colecciones_portada', items: collections },
  ];
  await insertMissing(SiteContent.collection, ['bloque'], await prepareAll(SiteContent, blocks));
  await insertMissing(SocialLink.collection, ['url'], await prepareAll(SocialLink, site.perfiles));

  const productIds = await idsBy(Product.collection, 'slug');
  const posts = site.publicaciones.map(({ productos, ...post }) => ({
    ...post,
    product_ids: productos.map((slug) => productIds.get(slug)).filter(Boolean),
  }));
  await insertMissing(SocialPost.collection, ['plataforma', 'imagen'], await prepareAll(SocialPost, posts));
}

export async function hashSeedPassword() {
  const password = readRequired('SEED_USER_PASSWORD');
  if (!isStrongPassword(password)) throw new Error(`SEED_USER_PASSWORD: ${PASSWORD_POLICY_MESSAGE}`);
  return hashPassword(password);
}

async function seedUsers() {
  const password_hash = await hashSeedPassword();
  const docs = users.usuarios.map(({ id: _id, ...user }) => ({ ...user, password_hash }));
  await insertMissing(User.collection, ['email'], await prepareAll(User, docs));
}

/** Carga seed/*.json en dev o staging (el costo de compra es sintético: nunca en producción). Inserta solo lo que falta: se puede correr varias veces. */
export async function seedDatabase() {
  await seedProducts(costs.costos);
  await seedOrders();
  await seedSite();
  await seedUsers();
}

/** Producción: solo el catálogo real y el contenido del sitio; usuarios, pedidos y costos de seed/ son sintéticos. */
export async function seedCatalog() {
  await seedProducts({});
  await seedSite();
}

/** Lo que db:seed carga según la base destino: en producción, nunca los datos sintéticos de seed/. */
export function seedFor(dbName) {
  return isProductionDatabase(dbName) ? seedCatalog() : seedDatabase();
}
