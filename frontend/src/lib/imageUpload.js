import { env } from '@/lib/env';

/** Límites de foto del TRD §5 y 4.7, compartidos por el navegador y el mock del servidor. */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const maxImageBytes = env.uploadMaxMb * 1024 * 1024;

export const MISSING_PHOTO_MESSAGE = 'Sube al menos una foto para publicar la prenda';
/** La tienda muestra la primera foto de toda prenda publicada o programada: sin fotos solo puede quedar en borrador. */
export const lacksRequiredPhoto = ({ estado_publicacion, imagenes }) => estado_publicacion !== 'borrador' && !imagenes?.length;

/** Motivo por el que la imagen no se puede subir ('type' o 'size'), o null si es válida. */
export function imageUploadProblem(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'type';
  if (file.size > maxImageBytes) return 'size';
  return null;
}
