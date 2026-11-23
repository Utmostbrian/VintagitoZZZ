import { env } from '@/lib/env';
import { ACCEPTED_IMAGE_TYPES, maxImageBytes } from '@/lib/imageUpload';
import { uploadProductImage } from '@/services/adminService';

/** Mismo filtro que el servidor (TRD §5): se rechaza en el navegador para no subir de más. */
function imageFileError(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return `«${file.name}»: solo se admiten fotos JPEG, PNG o WebP`;
  if (file.size > maxImageBytes) return `«${file.name}» supera ${env.uploadMaxMb} MB`;
  return null;
}

/**
 * Sube las fotos en orden y no lanza: devuelve los public_id subidos y, si una foto es inválida
 * o su subida falla, el mensaje que la nombra. Las ya subidas se devuelven para que el
 * reintento no las repita ni deje copias huérfanas en el servidor.
 */
export async function uploadImages(files) {
  const invalid = files.map(imageFileError).find(Boolean);
  if (invalid) return { publicIds: [], error: invalid };
  const publicIds = [];
  for (const file of files) {
    try {
      const { public_id: publicId } = await uploadProductImage(file);
      publicIds.push(publicId);
    } catch (error) {
      return { publicIds, error: `«${file.name}»: ${error.message}` };
    }
  }
  return { publicIds, error: null };
}
