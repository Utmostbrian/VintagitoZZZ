import { COUNTRY_CODE_PATTERN } from '../src/lib/constants.js';
import { RETURN_FEES, RETURN_METHODS, RETURN_POLICY_CATEGORIES } from '../src/lib/seo.js';
import { SiteContent } from '../src/models/siteContent.js';

// El envío y las devoluciones salen tal cual al JSON-LD y al feed de Merchant Center: una escritura fuera
// de Mongoose con un país o una categoría inválidos rompería los datos estructurados de toda la tienda.
const nullableObject = (required, properties) => ({ bsonType: ['object', 'null'], required, properties });
const countryCode = { bsonType: 'string', pattern: COUNTRY_CODE_PATTERN.source };
const nonNegative = { bsonType: ['int', 'long', 'double', 'decimal'], minimum: 0 };
const optionalEnum = (catalog) => ({ enum: [...Object.keys(catalog), null] });
const dayRange = { bsonType: 'object', required: ['min', 'max'], properties: { min: nonNegative, max: nonNegative } };

const validator = {
  $jsonSchema: {
    bsonType: 'object',
    required: ['bloque'],
    properties: {
      bloque: { bsonType: 'string' },
      envio: nullableObject(['pais', 'costo', 'dias_preparacion', 'dias_transito'], {
        pais: countryCode,
        costo: nonNegative,
        dias_preparacion: dayRange,
        dias_transito: dayRange,
      }),
      devoluciones: nullableObject(['pais', 'categoria'], {
        pais: countryCode,
        categoria: { enum: Object.keys(RETURN_POLICY_CATEGORIES) },
        dias: { bsonType: ['int', 'long', 'double', 'decimal', 'null'], minimum: 1 },
        metodo: optionalEnum(RETURN_METHODS),
        cargo: optionalEnum(RETURN_FEES),
      }),
    },
  },
};

const setValidator = (db, options) => db.command({ collMod: SiteContent.collection.collectionName, ...options });

export async function up(db) {
  await setValidator(db, { validator, validationLevel: 'moderate', validationAction: 'error' });
}

export async function down(db) {
  await setValidator(db, { validator: {}, validationLevel: 'strict', validationAction: 'error' });
}
