// Desde lg CATÁLOGO y Colección ocupan todo el ancho; las piezas guardan los márgenes del SVG de 1440 px.
export const CATALOG_BOX = 'w-full px-4 sm:px-6 lg:px-0';

// Marco de la grilla de prendas (y del banner de Colección): va del borde de la primera tarjeta del SVG al de la
// última, con la misma distancia a cada borde de la página, y se estira con la ventana.
export const CARD_FRAME = {
  catalog: 'lg:ml-[86px] lg:mr-[76px]',
  collection: 'lg:ml-[88px] lg:mr-[78px]',
};
