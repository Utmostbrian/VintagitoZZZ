import site from '../../seed/site.json' with { type: 'json' };

// Captura de cada perfil para las tarjetas de «¡Nuestras Redes!» («01 · Home — MÓVIL») en las bases que ya cargaron
// los perfiles sin ella. Solo llena capturas vacías del mismo perfil (por url): no pisa la que se cargó después.
const seededProfiles = site.perfiles.filter((profile) => profile.captura);

const setCaptures = (db, current, next) =>
  db.collection('social_links').bulkWrite(
    seededProfiles.map((profile) => ({
      updateOne: { filter: { url: profile.url, ...current(profile) }, update: { $set: { captura: next(profile) } } },
    })),
  );

export async function up(db) {
  await setCaptures(db, () => ({ captura: null }), (profile) => profile.captura);
}

export async function down(db) {
  await setCaptures(db, (profile) => ({ 'captura.cloudinary_public_id': profile.captura.cloudinary_public_id }), () => null);
}
