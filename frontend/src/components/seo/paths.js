import { env } from '@/lib/env';

/** Rutas públicas que comparten la canónica, las migas y el sitemap del Core API. */
export const siteUrl = (path) => `${env.siteUrl}${path}`;
export const catalogPath = (...slugs) => ['/catalogo', ...slugs].join('/');
export const ABOUT_PATH = '/nosotros';
export const productPath = (productId) => `/prenda/${productId}`;
