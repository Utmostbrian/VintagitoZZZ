import { randomUUID } from 'node:crypto';
import cloudinary from '../config/cloudinary.js';
import config from '../config/env.js';
import { stripExif } from '../utils/stripExif.js';

/** Subcarpetas de CLOUDINARY_FOLDER por tipo de archivo. */
export const MEDIA_FOLDERS = { site: 'site', products: 'products', documents: 'documents' };

/**
 * Sube un buffer con nombre aleatorio y devuelve la respuesta de Cloudinary con public_id relativo,
 * eliminando metadatos EXIF si es imagen (TRD §4.7).
 */
export function uploadToCloudinary(buffer, { folder, type = 'upload', resourceType = 'image' }) {
  const fileId = randomUUID();
  const cleanBuffer = resourceType === 'image' ? stripExif(buffer) : buffer;

  const uploadOptions = {
    folder: `${config.CLOUDINARY_FOLDER}/${folder}`,
    public_id: fileId,
    type,
    resource_type: resourceType,
  };

  if (resourceType === 'image') {
    uploadOptions.image_metadata = false;
    uploadOptions.flags = 'strip_profile';
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) return reject(error);
        const relativePublicId = result.public_id.startsWith(`${config.CLOUDINARY_FOLDER}/`)
          ? result.public_id.slice(config.CLOUDINARY_FOLDER.length + 1)
          : result.public_id;
        resolve({
          ...result,
          public_id: relativePublicId,
          full_public_id: result.public_id,
        });
      },
    ).end(cleanBuffer);
  });
}
