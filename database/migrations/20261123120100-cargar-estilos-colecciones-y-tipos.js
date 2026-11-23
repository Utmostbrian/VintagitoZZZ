import catalog from '../../seed/catalog.json' with { type: 'json' };
import { Coleccion, GarmentType, Style } from '../src/models/taxonomy.js';
import { idsBy, insertMissing, toInsertable } from '../src/lib/upsert.js';

// Estilos, colecciones y tipos decididos el 23/11/2026 (CAMBIOS_PRD_TRD, cambio 6). Van a todos los
// entornos, incluido prod; el administrador los edita después desde el panel (RF-16).
export async function up(db) {
  const styles = await Promise.all(catalog.estilos.map(({ colecciones: _collections, ...style }) => toInsertable(Style, style)));
  await insertMissing(db.collection('styles'), ['slug'], styles);

  const styleIds = await idsBy(db.collection('styles'), 'slug');
  const collections = await Promise.all(
    catalog.estilos.flatMap((style) =>
      style.colecciones.map((collection, index) =>
        toInsertable(Coleccion, { ...collection, estilo_id: styleIds.get(style.slug), orden: index + 1 }),
      ),
    ),
  );
  await insertMissing(db.collection('collections'), ['slug'], collections);

  const types = await Promise.all(catalog.tipos.map((type) => toInsertable(GarmentType, type)));
  await insertMissing(db.collection('garment_types'), ['slug'], types);
}

// Solo borra lo que ninguna prenda usa, para no dejar prendas huérfanas.
export async function down(db) {
  const removeUnused = async (name, field, slugs) => {
    const used = await db.collection('products').distinct(field);
    await db.collection(name).deleteMany({ slug: { $in: slugs }, _id: { $nin: used } });
  };
  await removeUnused('collections', 'coleccion_id', catalog.estilos.flatMap(({ colecciones }) => colecciones.map(({ slug }) => slug)));
  await removeUnused('styles', 'estilo_id', catalog.estilos.map(({ slug }) => slug));
  await removeUnused('garment_types', 'tipo_id', catalog.tipos.map(({ slug }) => slug));
}
