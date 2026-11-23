import { env } from '@/lib/env';

/** Anchos responsivos del TRD v1.4 §2 (w_400, w_800, w_1200), entregados en WebP/AVIF por el CDN. */
export const RESPONSIVE_WIDTHS = [400, 800, 1200];

const isLocalAsset = (source) => source.startsWith('/') || /^https?:\/\//.test(source);

/**
 * Construye la URL de transformación (f_auto,q_auto,w_<ancho>) a partir del public_id relativo
 * guardado en MongoDB (TRD v1.4 §2 y 4.7). Las rutas que empiezan con «/» son recursos
 * estáticos del equipo UI servidos desde public/assets.
 */
export function imageUrl(source, { width } = {}) {
  if (isLocalAsset(source)) return source;
  const transforms = ['f_auto', 'q_auto', 'c_limit', width && `w_${width}`].filter(Boolean).join(',');
  return `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/${transforms}/${env.cloudinaryFolder}/${source}`;
}

export function imageSrcSet(source, widths = RESPONSIVE_WIDTHS) {
  if (isLocalAsset(source)) return undefined;
  return widths.map((width) => `${imageUrl(source, { width })} ${width}w`).join(', ');
}
