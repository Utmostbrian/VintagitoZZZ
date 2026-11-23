// El ancho útil de CATÁLOGO y Colección va de 87 a 1363 px en el lienzo de 1440: 10 px más a la
// derecha que .page-container (82–1358), por eso estas pantallas no lo reutilizan. Por debajo de
// 1440 px se conserva el margen lateral para que la grilla no toque el borde.
export const CATALOG_BOX = 'mx-auto w-full max-w-[1286px] px-4 sm:px-6';
export const CATALOG_CONTAINER = `${CATALOG_BOX} min-[90rem]:pr-0 min-[90rem]:pl-[10px]`;
