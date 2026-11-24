// Desde lg CATÁLOGO y Colección ocupan todo el ancho y cada pieza lleva su centro a la fracción del SVG de 1440 px.
export const CATALOG_BOX = 'w-full px-4 sm:px-6 lg:px-0';

// La grilla de prendas y el banner de Colección comparten un marco que va del borde de la primera tarjeta (centro en
// 217,5) al de la última (centro en 1232,5). Las columnas del SVG están separadas 337, 339 y 339 px; el centro 724,25
// reparte esa diferencia para que ninguna tarjeta se corra más de un píxel.
export const CARD_FRAME = {
  catalog: 'lg:relative lg:w-[calc(1015/1440*100%+263px)] lg:wf-cx-724.25',
  collection: 'lg:relative lg:w-[calc(1015/1440*100%+259px)] lg:wf-cx-724.25',
};
