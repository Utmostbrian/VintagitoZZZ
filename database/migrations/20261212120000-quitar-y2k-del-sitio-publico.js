import * as y2kCollection from './20261203120000-coleccion-y2k-en-portada.js';
import * as y2kProducts from './20261208120000-prendas-en-coleccion-y2k.js';

// Pedido del usuario (12/12/2026, CAMBIOS_PRD_TRD cambio 50): Y2K sale del sitio público. Revierte los cambios 45 y 47
// con sus propias migraciones, que no pisan lo que cambió el panel, y desactiva estilo y colección en lugar de borrarlos:
// la API pública, el sitemap y la portada ya ocultan lo inactivo, y el panel puede volver a activarlos.
const STYLE = 'y2k';

const setActive = (db, active) =>
  Promise.all([
    db.collection('styles').updateOne({ slug: STYLE }, { $set: { activo: active } }),
    db.collection('collections').updateOne({ slug: STYLE }, { $set: { activa: active } }),
  ]);

export async function up(db) {
  await y2kProducts.down(db);
  await y2kCollection.down(db);
  await setActive(db, false);
}

export async function down(db) {
  await setActive(db, true);
  await y2kCollection.up(db);
  await y2kProducts.up(db);
}
