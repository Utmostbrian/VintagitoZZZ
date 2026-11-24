import catalog from '../../seed/catalog.json' with { type: 'json' };

// Foto del banner de cada wireframe «Colección …» (CAMBIOS_PRD_TRD, cambio 38) para las bases que ya
// cargaron las colecciones sin portada. Solo llena portadas vacías: no pisa la que el panel cambió.
const seededBanners = catalog.estilos.flatMap((style) => style.colecciones).filter((collection) => collection.portada);

const setBanners = (db, current, next) =>
  db.collection('collections').bulkWrite(
    seededBanners.map((collection) => ({
      updateOne: { filter: { slug: collection.slug, portada: current(collection) }, update: { $set: { portada: next(collection) } } },
    })),
  );

export async function up(db) {
  await setBanners(db, () => null, (collection) => collection.portada);
}

export async function down(db) {
  await setBanners(db, (collection) => collection.portada, () => null);
}
