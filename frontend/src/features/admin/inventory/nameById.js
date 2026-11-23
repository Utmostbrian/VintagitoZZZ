/** Nombre visible de un estilo, tipo o colección por su id; «—» si ya no existe. */
export const nameById = (items, id) => items.find((item) => item._id === id)?.nombre ?? '—';
