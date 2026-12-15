import catalog from '../../seed/catalog.json' with { type: 'json' };

// Pedido del usuario (15/12/2026, CAMBIOS_PRD_TRD cambio 55): cada colección muestra solo las 8 prendas de su
// wireframe corregido. Las bases que ya cargaron las colecciones no tienen la lista; las prendas no se mueven, así que
// las que salen de la página siguen en el catálogo con su estilo. Solo llena una lista vacía y down solo quita la del
// seed: no pisa la que cambió otra vía.
const curated = catalog.estilos.flatMap((style) => style.colecciones).filter((collection) => collection.prendas?.length);

const setGarments = (db, filter, update) =>
  db.collection('collections').bulkWrite(
    curated.map((collection) => ({ updateOne: { filter: { slug: collection.slug, ...filter(collection) }, update: update(collection) } })),
  );

export const up = (db) => setGarments(db, () => ({ 'prendas.0': { $exists: false } }), ({ prendas }) => ({ $set: { prendas } }));

export const down = (db) => setGarments(db, ({ prendas }) => ({ prendas }), () => ({ $set: { prendas: [] } }));
