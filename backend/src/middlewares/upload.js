import multer from 'multer';
import { env } from '../config/env.js';
import { detectMimeType } from '../utils/magicBytes.js';
import { PayloadTooLargeError, UnsupportedMediaTypeError } from '../errors/index.js';

// Multer en memoria: ningún archivo se guarda en el disco local efímero del servidor
const storage = multer.memoryStorage();

export const uploadImages = multer({
  storage,
  limits: {
    fileSize: env.UPLOAD_MAX_MB * 1024 * 1024 // 5 MB
  }
});

export const uploadDocs = multer({
  storage,
  limits: {
    fileSize: env.DOCS_MAX_MB * 1024 * 1024 // 10 MB
  }
});

/**
 * Middleware para validar tipo real por firma binaria (magic bytes) de imágenes
 */
export function validateImageMagicBytes(req, res, next) {
  const files = req.files ? (Array.isArray(req.files) ? req.files : Object.values(req.files).flat()) : (req.file ? [req.file] : []);

  if (files.length === 0) return next();

  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

  for (const file of files) {
    const detected = detectMimeType(file.buffer);
    if (!detected || !allowedMimes.includes(detected)) {
      return next(new UnsupportedMediaTypeError(
        `El archivo "${file.originalname}" no es una imagen válida (se aceptan solo JPEG, PNG y WebP)`
      ));
    }
    file.detectedMime = detected;
  }

  next();
}

/**
 * Middleware para validar tipo real por firma binaria de documentos (PDF, JPEG, PNG)
 */
export function validateDocMagicBytes(req, res, next) {
  if (!req.file) return next();

  const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png'];
  const detected = detectMimeType(req.file.buffer);

  if (!detected || !allowedMimes.includes(detected)) {
    return next(new UnsupportedMediaTypeError(
      `El documento "${req.file.originalname}" no es válido (se aceptan solo PDF, JPEG y PNG)`
    ));
  }

  req.file.detectedMime = detected;
  next();
}

/**
 * Manejador de errores de Multer para formatear 413 y 415 según TRD
 */
export function handleMulterError(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new PayloadTooLargeError(`El archivo supera el límite permitido`));
    }
    return next(new UnsupportedMediaTypeError(`Error en la carga de archivos: ${err.message}`));
  }
  next(err);
}
