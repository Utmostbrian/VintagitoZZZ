// Orden de llenado: primero la tarjeta central y luego las vecinas, para no repetir prendas si hay pocas.
const SLOT_OFFSETS = [0, 1, -1, 2, -2];

/** Posiciones visibles del carrusel de favoritos: la prenda activa al centro y hasta dos a cada lado. */
export function carouselSlots(count, active) {
  if (count === 0) return [];
  const slots = [];
  const used = new Set();
  for (const offset of SLOT_OFFSETS) {
    const index = (((active + offset) % count) + count) % count;
    if (used.has(index)) continue;
    used.add(index);
    slots.push({ index, offset });
  }
  return slots.sort((a, b) => a.offset - b.offset);
}
