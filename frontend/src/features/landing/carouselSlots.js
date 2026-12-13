export const VISIBLE_REACH = 2;

/** Índice dentro de [0, count) para un paso de a uno más allá de cualquiera de los extremos. */
export const wrapIndex = (index, count) => (index + count) % count;

/**
 * Lugar de cada favorito: la prenda activa al centro y el resto a su distancia más corta dando la vuelta. Las que
 * quedan a más de dos lugares se estacionan ocultas, así entran y salen con un fundido en vez de aparecer de golpe.
 * Van en el orden de las prendas: si React moviera una carta en el DOM, el navegador cortaría la transición de su recorte.
 */
export function carouselSlots(count, active) {
  return Array.from({ length: count }, (_, index) => {
    const ahead = wrapIndex(index - active, count);
    return { index, offset: ahead <= count / 2 ? ahead : ahead - count };
  });
}

export const isParked = (offset) => Math.abs(offset) > VISIBLE_REACH;
