import { MANUAL_ORDER_ORIGIN } from '../src/lib/constants.js';
import { Order } from '../src/models/order.js';

// Una venta marcada a mano desde Inventario se registra como pedido con origen «manual». El validador de orders
// tiene cerrado el catálogo de orígenes desde la migración de validadores: se cambia solo esa regla sobre el validador
// vigente, como hace la del precio de compra, para no pisar requeridos ni estados.
const ORDERS = Order.collection.collectionName;

// Inventario busca la venta manual vigente de cada prenda vendida de la página; las ventas web no entran al índice.
export const MANUAL_SALE_INDEX = {
  name: 'manual_sale_by_product',
  key: { 'items.product_id': 1 },
  partialFilterExpression: { origen: MANUAL_ORDER_ORIGIN },
};

async function currentSchema(db) {
  const [collection] = await db.listCollections({ name: ORDERS }).toArray();
  return collection?.options?.validator?.$jsonSchema ?? { bsonType: 'object' };
}

async function setOrigins(db, origins) {
  const schema = await currentSchema(db);
  const properties = { ...schema.properties, origen: { ...schema.properties?.origen, enum: origins } };
  await db.command({ collMod: ORDERS, validator: { $jsonSchema: { ...schema, properties } } });
}

export async function up(db) {
  await setOrigins(db, Order.schema.path('origen').enumValues);
  await db.collection(ORDERS).createIndexes([MANUAL_SALE_INDEX]);
}

export async function down(db) {
  await db.collection(ORDERS).dropIndex(MANUAL_SALE_INDEX.name).catch(() => {});
  await setOrigins(db, Order.schema.path('origen').enumValues.filter((origin) => origin !== MANUAL_ORDER_ORIGIN));
}
