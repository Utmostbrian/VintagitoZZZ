import mongoose from 'mongoose';
import { Coleccion, GarmentType, Product, Style } from '@vintagitozzz/database';
import { slugify } from '../utils/slugify.js';

/** Dimensiones por las que se agrupan y filtran las prendas en reportes y en el asistente (TRD §4.4). */
export const PRODUCT_DIMENSIONS = Object.freeze({
  estilo: { field: 'estilo_id', model: Style, emptyLabel: 'General' },
  coleccion: { field: 'coleccion_id', model: Coleccion, emptyLabel: 'Sin colección' },
  tipo: { field: 'tipo_id', model: GarmentType, emptyLabel: 'Sin tipo' },
});

const TAXONOMY_FIELDS = Object.fromEntries(Object.values(PRODUCT_DIMENSIONS).map(({ field }) => [field, 1]));

/** Condición de `$match` con los filtros de estilo, colección y tipo que traen un id válido. */
export function taxonomyMatch(filters, fieldPrefix = '') {
  return Object.fromEntries(
    Object.entries(PRODUCT_DIMENSIONS)
      .filter(([name]) => mongoose.isObjectIdOrHexString(filters[name]))
      .map(([name, { field }]) => [`${fieldPrefix}${field}`, new mongoose.Types.ObjectId(filters[name])]),
  );
}

/**
 * Filtro de las prendas que muestran las páginas de `collections` ({ _id, prendas }): las que lista cada una por SKU
 * o, si no lista ninguna, todas las asignadas a ella (cambio 55). Va dentro de $and porque el stock disponible y el
 * cursor del listado también usan $or.
 */
export function collectionMembersMatch(collections) {
  const unlisted = collections.filter(({ prendas }) => !prendas?.length).map(({ _id }) => _id);
  const listed = collections.flatMap(({ prendas }) => prendas ?? []);
  return { $and: [{ $or: [{ coleccion_id: { $in: unlisted } }, { sku: { $in: listed } }] }] };
}

/**
 * Etapas que enlazan cada ítem de pedido ya desagregado (`$unwind: '$items'`) con su prenda en `product`.
 * Las ventas importadas por CSV no tienen product_id: se enlazan por SKU.
 */
export function itemProductStages(productFields = TAXONOMY_FIELDS) {
  const lookup = (localField, foreignField, as) => ({
    $lookup: { from: Product.collection.name, localField, foreignField, as, pipeline: [{ $project: productFields }] },
  });
  return [
    { $set: { item_sku: { $toUpper: '$items.sku' } } },
    lookup('items.product_id', '_id', 'by_id'),
    lookup('item_sku', 'sku', 'by_sku'),
    { $set: { product: { $first: { $concatArrays: ['$by_id', '$by_sku'] } } } },
    { $match: { product: { $ne: null } } },
  ];
}

/** Sin filtros de taxonomía no se enlaza nada: el reporte conserva su consulta original. */
export function itemTaxonomyStages(filters) {
  const match = taxonomyMatch(filters, 'product.');
  return Object.keys(match).length ? [...itemProductStages(), { $match: match }] : [];
}

/** Traduce los nombres de estilo, colección y tipo a sus ids; `unknown` lista los que no existen en la tienda. */
export async function resolveTaxonomyNames(names) {
  const requested = Object.entries(PRODUCT_DIMENSIONS).filter(([dimension]) => names[dimension]);
  const resolved = await Promise.all(requested.map(async ([dimension, { model }]) => {
    const name = names[dimension];
    const match = await model.findOne({ slug: slugify(name) }).select('_id').lean();
    return { dimension, name, id: match?._id };
  }));
  return {
    ids: Object.fromEntries(resolved.filter(({ id }) => id).map(({ dimension, id }) => [dimension, id])),
    unknown: resolved.filter(({ id }) => !id).map(({ name }) => name),
  };
}
