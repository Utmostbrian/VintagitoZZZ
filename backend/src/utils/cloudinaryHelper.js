import { Readable } from 'stream';
import cloudinary from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function uploadStream(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });

    const readable = new Readable();
    readable._read = () => {};
    readable.push(buffer);
    readable.push(null);
    readable.pipe(stream);
  });
}

/**
 * Sube una imagen pública (prenda o sitio)
 */
export async function uploadPublicImage(buffer, folderName, publicId = null) {
  const options = {
    folder: `vintagitozzz/${folderName}`,
    resource_type: 'image',
    type: 'upload',
    // Limpieza de metadatos EXIF y optimización básica en Cloudinary
    image_metadata: false,
    overwrite: true
  };
  if (publicId) {
    options.public_id = publicId;
  }

  const { Readable } = await import('stream');
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        logger.error({ error: error.message }, 'Error al subir a Cloudinary (public)');
        return reject(error);
      }
      resolve(result);
    });

    const readable = new Readable();
    readable._read = () => {};
    readable.push(buffer);
    readable.push(null);
    readable.pipe(stream);
  });
}

/**
 * Sube un documento privado (type: 'authenticated')
 */
export async function uploadAuthenticatedDoc(buffer, filename, isPdf = false) {
  const options = {
    folder: 'vintagitozzz/documents',
    resource_type: isPdf ? 'raw' : 'image',
    type: 'authenticated', // Acceso restringido
    overwrite: true
  };

  const { Readable } = await import('stream');
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        logger.error({ error: error.message }, 'Error al subir a Cloudinary (authenticated)');
        return reject(error);
      }
      resolve(result);
    });

    const readable = new Readable();
    readable._read = () => {};
    readable.push(buffer);
    readable.push(null);
    readable.pipe(stream);
  });
}

/**
 * Genera una URL firmada temporal de 5 minutos para descarga privada
 */
export function generateSignedDownloadUrl(publicId, resourceType = 'image', format = 'pdf') {
  // Expiración: 5 minutos (300 segundos) a partir de ahora
  const expiresAt = Math.floor(Date.now() / 1000) + 300;

  // Cloudinary URL firmada con expiración
  const url = cloudinary.url(publicId, {
    type: 'authenticated',
    resource_type: resourceType,
    sign_url: true,
    expires_at: expiresAt,
    secure: true
  });

  return {
    url,
    expiraEnSegundos: 300,
    expiraA: new Date(expiresAt * 1000)
  };
}

/**
 * Elimina un recurso de Cloudinary
 */
export async function deleteFromCloudinary(publicId, resourceType = 'image', type = 'upload') {
  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: type
    });
  } catch (error) {
    logger.warn({ error: error.message, publicId }, 'No se pudo eliminar de Cloudinary');
  }
}
