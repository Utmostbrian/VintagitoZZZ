/**
 * La ficha (P-03) se abre como ventana sobre la página actual con ?prenda=<id>, así funciona
 * igual desde la landing, el catálogo, una colección o el carrito, y el enlace se puede compartir.
 */
export const PRODUCT_QUERY_PARAM = 'prenda';

export function productHref(location, productId) {
  const params = new URLSearchParams(location.search);
  params.set(PRODUCT_QUERY_PARAM, productId);
  return `${location.pathname}?${params.toString()}`;
}
