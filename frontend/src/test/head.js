/** Lectura del <head> que React 19 arma con las etiquetas nativas de SeoHead. */
export const metaContent = (selector) => document.head.querySelector(`meta[${selector}]`)?.getAttribute('content');
export const canonicalUrl = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');
export const jsonLdBlocks = () =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map((script) => JSON.parse(script.textContent));
export const jsonLdOfType = (type) => jsonLdBlocks().find((data) => data['@type'] === type);
