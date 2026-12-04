import catalog from '../../seed/catalog.json' with { type: 'json' };
import site from '../../seed/site.json' with { type: 'json' };

// Tarjeta de «Nuestras Colecciones» y banner de Y2K (CAMBIOS_PRD_TRD, cambio 45) para las bases que ya cargaron la
// portada y las colecciones sin ellos. Ninguna de las dos pisa lo que cambió el panel: la tarjeta entra al final solo si
// la portada no la tiene y le queda lugar, y el banner solo llena una portada vacía.
const STYLE = 'y2k';
const card = site.colecciones_portada.find((item) => item.estilo === STYLE);
const { slug, portada } = catalog.estilos.find((style) => style.slug === STYLE).colecciones[0];

export async function up(db) {
  await db.collection('collections').updateOne({ slug, portada: null }, { $set: { portada } });
  await db.collection('site_content').updateOne(
    {
      'bloque': 'colecciones_portada',
      'items.estilo': { $ne: STYLE },
      '$expr': { $lt: [{ $size: '$items' }, site.limites_portada.colecciones] },
    },
    [{ $set: { items: { $concatArrays: ['$items', [{ ...card, orden: { $add: [{ $size: '$items' }, 1] } }]] } } }],
  );
}

export async function down(db) {
  await db.collection('collections').updateOne({ slug, portada }, { $set: { portada: null } });
  await db
    .collection('site_content')
    .updateOne({ bloque: 'colecciones_portada' }, { $pull: { items: { estilo: STYLE, cloudinary_public_id: card.cloudinary_public_id } } });
}
