import config from '../config/env.js';

/** URLs públicas de la tienda: no dependen del Host que llega al API. */
export const siteUrl = (path) => `${config.SITE_URL}${path}`;
export const productUrl = (id) => siteUrl(`/prenda/${id}`);
