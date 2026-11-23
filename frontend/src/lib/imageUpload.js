import { env } from './env';

/** Formatos de imagen que acepta el backend (TRD v1.4 4.7). */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const BYTES_PER_MEGABYTE = 1024 * 1024;

/** Motivo por el que la imagen no se puede subir ('type' o 'size'), o null si es válida. */
export function imageUploadProblem(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'type';
  if (file.size > env.uploadMaxMb * BYTES_PER_MEGABYTE) return 'size';
  return null;
}
