import { Customer } from '../src/models/customer.js';
import { Order } from '../src/models/order.js';
import { Product } from '../src/models/product.js';
import { Coleccion, GarmentType, Style } from '../src/models/taxonomy.js';
import { User } from '../src/models/user.js';

// Campos requeridos y estados cerrados del TRD v1.4 §3, sacados de los modelos para no repetirlos.
// Una escritura fuera de Mongoose (scripts, mongosh, imports) choca igual con la base. «moderate» no
// revalida documentos viejos que ya no cumplan hasta que se los corrija. Si un modelo cambia sus
// requeridos o un catálogo de constants.js, una migración nueva vuelve a llamar a `up`.
const VALIDATED_MODELS = [User, Style, Coleccion, GarmentType, Product, Customer, Order];

const BSON_TYPES = { String: 'string', ObjectId: 'objectId', Number: 'number', Boolean: 'bool', Date: 'date', Embedded: 'object' };

const isTopLevel = (path) => !path.includes('.');

function propertiesOf(schema) {
  const properties = {};
  for (const path of schema.requiredPaths().filter(isTopLevel)) {
    properties[path] = { bsonType: BSON_TYPES[schema.path(path).instance] };
  }
  schema.eachPath((path, type) => {
    if (isTopLevel(path) && type.enumValues?.length) properties[path] = { ...properties[path], enum: type.enumValues };
  });
  return properties;
}

const validatorFor = (schema) => ({
  $jsonSchema: {
    bsonType: 'object',
    required: schema.requiredPaths().filter(isTopLevel),
    properties: propertiesOf(schema),
  },
});

const setValidator = (db, Model, options) => db.command({ collMod: Model.collection.collectionName, ...options });

export async function up(db) {
  for (const Model of VALIDATED_MODELS) {
    await setValidator(db, Model, { validator: validatorFor(Model.schema), validationLevel: 'moderate', validationAction: 'error' });
  }
}

export async function down(db) {
  for (const Model of VALIDATED_MODELS) {
    await setValidator(db, Model, { validator: {}, validationLevel: 'strict', validationAction: 'error' });
  }
}
