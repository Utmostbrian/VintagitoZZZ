import { env } from './env';

/** Anchos que se piden a Cloudinary para srcset (RNF-02: varios tamaños en WebP/AVIF). */
export const RESPONSIVE_WIDTHS = [240, 360, 480, 720, 960, 1440];

const isLocalAsset = (source) => source.startsWith('/') || /^https?:\/\//.test(source);

/**
 * Convierte la clave relativa guardada en la base de datos (TRD 4.7) en la URL de entrega.
 * Las rutas que empiezan con «/» son recursos del equipo UI servidos desde public/.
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
