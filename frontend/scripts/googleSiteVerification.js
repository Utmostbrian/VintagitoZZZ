/**
 * Meta de verificación de Google Search Console en el <head> del index.html servido, solo cuando el entorno define
 * VITE_GOOGLE_SITE_VERIFICATION. Va en el HTML y no se agrega desde React porque Search Console la busca en la
 * respuesta de la portada y la vuelve a comprobar periódicamente: debe quedarse publicada después de verificar.
 */
export function googleSiteVerification() {
  let token;
  return {
    name: 'google-site-verification',
    configResolved(config) {
      token = config.env.VITE_GOOGLE_SITE_VERIFICATION;
    },
    transformIndexHtml() {
      return token ? [{ tag: 'meta', attrs: { name: 'google-site-verification', content: token }, injectTo: 'head' }] : [];
    },
  };
}
