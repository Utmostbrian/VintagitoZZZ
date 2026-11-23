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

/** Etiquetas UTM del enlace compartido desde la ficha (RF-14, TRD §4.5) para medir de dónde llegan las visitas. */
const SHARE_UTM = Object.freeze({ utm_source: 'compartir', utm_medium: 'social', utm_campaign: 'ficha_prenda' });

export function productShareUrl(location, productId) {
  const url = new URL(productHref({ pathname: location.pathname, search: '' }, productId), window.location.origin);
  Object.entries(SHARE_UTM).forEach(([key, value]) => url.searchParams.set(key, value));
  return url.toString();
}
