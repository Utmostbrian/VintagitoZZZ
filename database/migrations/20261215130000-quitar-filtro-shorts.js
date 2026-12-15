import { GarmentType } from '../src/models/taxonomy.js';
import { toInsertable } from '../src/lib/upsert.js';

// Pedido del usuario (15/12/2026, CAMBIOS_PRD_TRD cambio 56): «Shorts» sale de Categorías porque no está en los
// wireframes. Sus prendas no se pierden: pasan a Pantalones, el tipo más cercano, y el tipo se borra para que la API
// pública deje de listarlo. Las predicciones del tipo borrado salen del último entrenamiento: el siguiente las recalcula.
const REMOVED_TYPE = { slug: 'shorts', nombre: 'Shorts', orden: 5 };
const TARGET_TYPE_SLUG = 'pantalones';
// Las prendas que el seed tenía como shorts: el down solo devuelve estas, no las que el panel cargó después como pantalón.
export const SHORTS_SKUS = ['VTZ-0013', 'VTZ-0014', 'VTZ-0015', 'VTZ-0016'];

const findType = (db, slug) => db.collection('garment_types').findOne({ slug });

export async function up(db) {
  const [removed, target] = await Promise.all([findType(db, REMOVED_TYPE.slug), findType(db, TARGET_TYPE_SLUG)]);
  if (!removed || !target) return;
  await db.collection('products').updateMany({ tipo_id: removed._id }, { $set: { tipo_id: target._id } });
  await db.collection('forecasts').updateMany({}, { $pull: { predicciones: { tipo_id: removed._id } } });
  await db.collection('garment_types').deleteOne({ _id: removed._id });
}

export async function down(db) {
  const target = await findType(db, TARGET_TYPE_SLUG);
  if (!target) return;
  if (!(await findType(db, REMOVED_TYPE.slug))) {
    await db.collection('garment_types').insertOne(await toInsertable(GarmentType, REMOVED_TYPE));
  }
  const restored = await findType(db, REMOVED_TYPE.slug);
  await db.collection('products').updateMany({ sku: { $in: SHORTS_SKUS }, tipo_id: target._id }, { $set: { tipo_id: restored._id } });
}
