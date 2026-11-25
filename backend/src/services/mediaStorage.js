import { randomUUID } from 'node:crypto';
import cloudinary from '../config/cloudinary.js';
import config from '../config/env.js';

/** Subcarpetas de CLOUDINARY_FOLDER por tipo de archivo. */
export const MEDIA_FOLDERS = { site: 'site', products: 'products', documents: 'documents' };

/** Sube un buffer con nombre aleatorio y devuelve la respuesta de Cloudinary (public_id, resource_type...). */
export function uploadToCloudinary(buffer, { folder, type = 'upload', resourceType = 'image' }) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: `${config.CLOUDINARY_FOLDER}/${folder}`, public_id: randomUUID(), type, resource_type: resourceType },
      (error, result) => (error ? reject(error) : resolve(result)),
    ).end(buffer);
  });
}
