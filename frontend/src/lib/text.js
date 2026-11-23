/** Texto comparable sin mayúsculas ni tildes, para búsquedas en español («sesión» = «sesion»). */
export const normalizeText = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
