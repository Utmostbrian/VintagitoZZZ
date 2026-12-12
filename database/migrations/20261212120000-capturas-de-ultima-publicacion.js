import site from '../../seed/site.json' with { type: 'json' };

// Corrección del 12/12/2026: la tarjeta de «Nuestras Redes» muestra la última publicación de cada red en vez de la
// captura del perfil. Las capturas de perfil que cargó 20261202120000 ya no están en el seed: quedan aquí para que up
// solo reemplace esas (no pisa una cargada después) y down pueda devolverlas.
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

const seededProfiles = site.perfiles.filter((profile) => profile.captura && PROFILE_CAPTURES[profile.plataforma]);

const replaceCaptures = (db, from, to) =>
  db.collection('social_links').bulkWrite(
    seededProfiles.map((profile) => ({
      updateOne: {
        filter: { url: profile.url, 'captura.cloudinary_public_id': from(profile).cloudinary_public_id },
        update: { $set: { captura: to(profile) } },
      },
    })),
  );

const profileCapture = (profile) => PROFILE_CAPTURES[profile.plataforma];
const latestPost = (profile) => profile.captura;

export async function up(db) {
  await replaceCaptures(db, profileCapture, latestPost);
}

export async function down(db) {
  await replaceCaptures(db, latestPost, profileCapture);
}
