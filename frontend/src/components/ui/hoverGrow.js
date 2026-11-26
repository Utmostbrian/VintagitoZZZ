// Hot feature (26/11/2026): la tarjeta crece un 8 % sobre sus vecinas, con una subida suave. Categorías y catálogo la
// agrandan bajo el cursor o el foco de teclado; el carrusel de Favoritos, siempre en la tarjeta central.
export const GROW_TRANSITION_CLASS = 'transition-transform duration-300 ease-out';
export const GROWN_CLASS = 'scale-108';
export const HOVER_GROW_CLASS = `${GROW_TRANSITION_CLASS} pointer-fine:hover:z-10 pointer-fine:hover:scale-108 focus-visible:z-10 focus-visible:scale-108 has-focus-visible:z-10 has-focus-visible:scale-108`;
