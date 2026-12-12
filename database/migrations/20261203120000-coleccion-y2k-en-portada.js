import site from '../../seed/site.json' with { type: 'json' };

// Tarjeta de «Nuestras Colecciones» y banner de Y2K (CAMBIOS_PRD_TRD, cambio 45) para las bases que ya cargaron la
// portada y las colecciones sin ellos. Ninguna de las dos pisa lo que cambió el panel: la tarjeta entra al final solo si
// la portada no la tiene y le queda lugar, y el banner solo llena una portada vacía.
const STYLE = 'y2k';
// Copiados de los seeds del cambio 45: el cambio 49 sacó Y2K de seed/site.json y seed/catalog.json.
export const Y2K_CARD = { estilo: STYLE, cloudinary_public_id: 'products/russell_sudadera_chompa3', orden: 5, visible: true };
export const Y2K_BANNER = { slug: STYLE, portada: 'products/nike_sudadera_morada3' };
const { slug, portada } = Y2K_BANNER;

export async function up(db) {
  await db.collection('collections').updateOne({ slug, portada: null }, { $set: { portada } });
  await db.collection('site_content').updateOne(
    {
      'bloque': 'colecciones_portada',
      'items.estilo': { $ne: STYLE },
      '$expr': { $lt: [{ $size: '$items' }, site.limites_portada.colecciones] },
    },
    [{ $set: { items: { $concatArrays: ['$items', [{ ...Y2K_CARD, orden: { $add: [{ $size: '$items' }, 1] } }]] } } }],
  );
}

export async function down(db) {
  await db.collection('collections').updateOne({ slug, portada }, { $set: { portada: null } });
  await db
    .collection('site_content')
    .updateOne({ bloque: 'colecciones_portada' }, { $pull: { items: { estilo: STYLE, cloudinary_public_id: Y2K_CARD.cloudinary_public_id } } });
}
