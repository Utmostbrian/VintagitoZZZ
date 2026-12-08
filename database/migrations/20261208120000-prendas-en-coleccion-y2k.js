// Pedido del usuario (08/12/2026, CAMBIOS_PRD_TRD cambio 47): Y2K llena su cuadrícula con prendas que estaban en otros
// estilos. El seed solo inserta lo que falta, así que las bases ya sembradas las mueven acá. Estilo y colección cambian
// juntos, como en el panel, y cada prenda solo se mueve si sigue donde la dejó el seed: no pisa lo que reasignó el panel.
const Y2K_COLLECTION = 'y2k';
// La colección anterior no puede salir de catalog.json: ahí estas prendas ya figuran en y2k.
export const PREVIOUS_COLLECTION_BY_SKU = {
  'VTZ-0001': 'deportivos',
  'VTZ-0002': 'deportivos',
  'VTZ-0003': 'deportivos',
  'VTZ-0006': 'deportivos',
  'VTZ-0007': 'deportivos',
  'VTZ-0013': 'deportivos',
  'VTZ-0012': 'streetwear',
  'VTZ-0024': 'streetwear',
};

async function placesBySlug(db) {
  const slugs = [Y2K_COLLECTION, ...new Set(Object.values(PREVIOUS_COLLECTION_BY_SKU))];
  const collections = await db.collection('collections').find({ slug: { $in: slugs } }).toArray();
  return new Map(collections.map(({ slug, _id: coleccion_id, estilo_id }) => [slug, { coleccion_id, estilo_id }]));
}

/**
 * `route(previous, y2k)` devuelve [desde, hacia] para cada prenda del mapa. Si el panel renombró o borró una de las
 * colecciones, sus prendas no se tocan: sin la guarda de la colección el filtro quedaría solo por SKU.
 */
async function moveProducts(db, route) {
  const places = await placesBySlug(db);
  const y2k = places.get(Y2K_COLLECTION);
  if (!y2k) return;
  const operations = Object.entries(PREVIOUS_COLLECTION_BY_SKU)
    .filter(([, slug]) => places.has(slug))
    .map(([sku, slug]) => {
      const [from, to] = route(places.get(slug), y2k);
      return { updateOne: { filter: { sku, ...from }, update: { $set: to } } };
    });
  if (operations.length) await db.collection('products').bulkWrite(operations);
}

export const up = (db) => moveProducts(db, (previous, y2k) => [previous, y2k]);

export const down = (db) => moveProducts(db, (previous, y2k) => [y2k, previous]);
