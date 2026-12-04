import { Product } from '../src/models/product.js';

// El precio de compra (costo) alimenta la ganancia bruta de cada prenda y la ganancia del reporte de finanzas: un costo
// negativo o en texto cargado fuera de Mongoose daría ganancias falsas. Se suma al validador vigente de
// products en vez de reescribirlo, para no pisar los requeridos y estados de la migración de validadores.
// Una migración futura que vuelva a llamar al `up` de los validadores debe llamar después a este `up`.
const PRODUCTS = Product.collection.collectionName;
const PURCHASE_PRICE_RULE = { bsonType: ['number', 'null'], minimum: 0 };

async function currentSchema(db) {
  const [collection] = await db.listCollections({ name: PRODUCTS }).toArray();
  return collection?.options?.validator?.$jsonSchema ?? { bsonType: 'object' };
}

async function setPurchasePriceRule(db, rule) {
  const { properties: { costo: _previousRule, ...properties } = {}, ...schema } = await currentSchema(db);
  const $jsonSchema = { ...schema, properties: rule ? { ...properties, costo: rule } : properties };
  await db.command({ collMod: PRODUCTS, validator: { $jsonSchema } });
}

export const up = (db) => setPurchasePriceRule(db, PURCHASE_PRICE_RULE);

export const down = (db) => setPurchasePriceRule(db, null);
