import site from '../../seed/site.json' with { type: 'json' };

// Captura de cada perfil para las tarjetas de «¡Nuestras Redes!» («01 · Home — MÓVIL») en las bases que ya cargaron
// los perfiles sin ella. Solo llena capturas vacías del mismo perfil (por url): no pisa la que se cargó después.
// Las capturas quedan fijas aquí y no se leen del seed: el seed cambió a la última publicación (20261212130000) y
// down tiene que seguir reconociendo las que puso up.
export const PROFILE_CAPTURES = {
  instagram: {
    cloudinary_public_id: 'site/social-instagram-profile',
    texto_alternativo:
      'Perfil de Instagram de VintagitoZzz: gato de la marca, 66 publicaciones, 38 seguidores, historias Drop y Envíos y las primeras publicaciones',
  },
  tiktok: {
    cloudinary_public_id: 'site/social-tiktok-profile',
    texto_alternativo:
      'Perfil de TikTok de vintagitozzz: gato de la marca, 139 seguidores, 8905 me gusta, historia Drop y los videos Drop 04 y Drop 03',
  },
};

const seededProfiles = site.perfiles.filter((profile) => PROFILE_CAPTURES[profile.plataforma]);
const profileCapture = (profile) => PROFILE_CAPTURES[profile.plataforma];

const setCaptures = (db, current, next) =>
  db.collection('social_links').bulkWrite(
    seededProfiles.map((profile) => ({
      updateOne: { filter: { url: profile.url, ...current(profile) }, update: { $set: { captura: next(profile) } } },
    })),
  );

export async function up(db) {
  await setCaptures(db, () => ({ captura: null }), profileCapture);
}

export async function down(db) {
  await setCaptures(db, (profile) => ({ 'captura.cloudinary_public_id': profileCapture(profile).cloudinary_public_id }), () => null);
}
