import site from '../../seed/site.json' with { type: 'json' };
import { PROFILE_CAPTURES } from './20261202120000-capturas-de-perfiles-sociales.js';

// Corrección del 12/12/2026: la tarjeta de «Nuestras Redes» muestra la última publicación de cada red en vez de la
// captura del perfil que cargó 20261202120000. up solo reemplaza esas (no pisa una cargada después) y down las devuelve.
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
