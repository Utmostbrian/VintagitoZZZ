import { cloudinaryImageUrl } from '@vintagitozzz/database/seo';
import { env } from '@/lib/env';

/** Anchos responsivos del TRD v1.4 §2 (w_400, w_800, w_1200), entregados en WebP/AVIF por el CDN. */
export const RESPONSIVE_WIDTHS = [400, 800, 1200];

const isLocalAsset = (source) => typeof source === 'string' && (source.startsWith('/') || /^https?:\/\//.test(source));

const deliveryUrl = (source, transforms) =>
  cloudinaryImageUrl({ cloudName: env.cloudinaryCloudName, folder: env.cloudinaryFolder, publicId: source, transforms });

/**
 * Construye la URL de transformación (f_auto,q_auto,w_<ancho>) a partir del public_id relativo
 * guardado en MongoDB (TRD v1.4 §2 y 4.7). Las rutas que empiezan con «/» son recursos
 * estáticos del equipo UI servidos desde public/assets.
 */
export function imageUrl(source, { width } = {}) {
  if (isLocalAsset(source)) return source;
  return deliveryUrl(source, ['f_auto', 'q_auto', 'c_limit', width && `w_${width}`].filter(Boolean).join(','));
}

export function imageSrcSet(source, widths = RESPONSIVE_WIDTHS) {
  if (isLocalAsset(source)) return undefined;
  return widths.map((width) => `${imageUrl(source, { width })} ${width}w`).join(', ');
}

/** URL absoluta para Open Graph y JSON-LD: las redes no resuelven rutas relativas al sitio. */
export function publicImageUrl(source, transforms) {
  if (source.startsWith('/')) return `${env.siteUrl}${source}`;
  if (isLocalAsset(source)) return source;
  return deliveryUrl(source, transforms);
}
