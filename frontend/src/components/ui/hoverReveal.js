// Bajo el cursor o el foco de teclado de la tarjeta (`group`); en pantallas táctiles, sin hover, queda siempre visible.
export const HOVER_REVEAL_CLASS = 'transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 group-focus-visible:opacity-100';
// Degradé negro de las tarjetas de portada (Categorías y Colecciones), que aparece recién con el cursor encima.
export const HOVER_SCRIM_CLASS = `absolute inset-0 bg-linear-to-b from-transparent to-scrim ${HOVER_REVEAL_CLASS}`;
