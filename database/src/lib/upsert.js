/** Valida y completa los valores por defecto con el modelo, sin conexión y sin _id propio. */
export async function toInsertable(Model, doc) {
  const instance = new Model(doc);
  await instance.validate();
  const { _id: _ignored, ...fields } = instance.toObject({ depopulate: true });
  return fields;
}

export const prepareAll = (Model, docs) => Promise.all(docs.map((doc) => toInsertable(Model, doc)));

/**
 * Inserta solo los documentos que faltan según `keys`. Lo que ya existe no se toca, así que
 * correrlo de nuevo no pisa lo que el administrador editó desde el panel.
 */
export async function insertMissing(collection, keys, docs) {
  if (!docs.length) return;
  const now = new Date();
  await collection.bulkWrite(
    docs.map((doc) => ({
      updateOne: {
        filter: Object.fromEntries(keys.map((key) => [key, doc[key]])),
        update: { $setOnInsert: { createdAt: now, updatedAt: now, ...doc } },
        upsert: true,
      },
    })),
  );
}

/** Mapa valor → _id para resolver los slugs y SKU de los datos semilla. */
export async function idsBy(collection, key) {
  const docs = await collection.find({}, { projection: { [key]: 1 } }).toArray();
  return new Map(docs.map((doc) => [doc[key], doc._id]));
}
