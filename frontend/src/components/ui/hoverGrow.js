// Hot feature (26/11/2026): la tarjeta crece un 8 % sobre sus vecinas, con una subida suave, bajo el cursor o el foco de
// teclado (Categorías y catálogo); en pantallas táctiles, mientras el dedo la toca. El carrusel de Favoritos usa la misma
// transición con su propia escala.
export const GROW_TRANSITION_CLASS = 'transition-transform';
export const HOVER_GROW_CLASS = `${GROW_TRANSITION_CLASS} pointer-fine:hover:z-10 pointer-fine:hover:scale-108 focus-visible:z-10 focus-visible:scale-108 has-focus-visible:z-10 has-focus-visible:scale-108 active:z-10 active:scale-108`;
