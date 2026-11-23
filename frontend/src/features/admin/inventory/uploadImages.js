import { env } from '@/lib/env';
import { ACCEPTED_IMAGE_TYPES, maxImageBytes } from '@/lib/imageUpload';
import { uploadProductImage } from '@/services/adminService';

/** Mismo filtro que el servidor (TRD §5): se rechaza en el navegador para no subir de más. */
function imageFileError(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return `«${file.name}»: solo se admiten fotos JPEG, PNG o WebP`;
  if (file.size > maxImageBytes) return `«${file.name}» supera ${env.uploadMaxMb} MB`;
  return null;
}

/** Sube las fotos válidas en orden y devuelve sus public_id; corta en la primera inválida. */
export async function uploadImages(files) {
  const invalid = files.map(imageFileError).find(Boolean);
  if (invalid) throw new Error(invalid);
  const publicIds = [];
  for (const file of files) {
    const { public_id: publicId } = await uploadProductImage(file);
    publicIds.push(publicId);
  }
  return publicIds;
}
