/** Portada visible que el sitio define para la colección de un estilo (RF-01). */
export const collectionCover = (siteData, styleSlug) =>
  siteData.site.colecciones_portada.find((item) => item.estilo === styleSlug && item.visible);
