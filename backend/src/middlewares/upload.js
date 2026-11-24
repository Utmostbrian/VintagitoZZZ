import multer from 'multer';
import crypto from 'node:crypto';
import config from '../config/env.js';
import { detectarTipoArchivo } from '../utils/magicBytes.js';
import AppError from '../utils/AppError.js';

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const TIPOS_DOCUMENTO = ['application/pdf', 'image/jpeg', 'image/png'];

/**
 * Filtro que valida el tipo MIME real del archivo usando bytes magicos.
 * No confia solo en la extension o el Content-Type declarado.
 */
function crearFiltroMime(tiposPermitidos) {
  return (_req, file, cb) => {
    // Validacion inicial por Content-Type declarado (pre-filtro rapido)
    if (!tiposPermitidos.includes(file.mimetype)) {
      return cb(AppError.unsupportedType(
        `Tipo de archivo no permitido: ${file.mimetype}`
      ));
    }
    cb(null, true);
  };
}

/**
 * Middleware post-upload que valida los bytes magicos de los archivos subidos.
 * Se ejecuta despues de multer para inspeccionar el buffer real.
 */
function validarMagicBytes(tiposPermitidos) {
  return (req, _res, next) => {
    const archivos = req.files || (req.file ? [req.file] : []);

    for (const archivo of archivos) {
      const tipo = detectarTipoArchivo(archivo.buffer);

      if (!tipo || !tiposPermitidos.includes(tipo.mime)) {
        return next(AppError.unsupportedType(
          'El contenido real del archivo no coincide con un tipo permitido'
        ));
      }

      // Asignar nombre unico con UUID para Cloudinary
      const uuid = crypto.randomUUID();
      archivo.originalname = `${uuid}.${tipo.extension}`;
      archivo.detectedMime = tipo.mime;
    }

    next();
  };
}

// Configuracion de multer con almacenamiento en memoria
const storageImagenes = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.UPLOAD_MAX_MB * 1024 * 1024 },
  fileFilter: crearFiltroMime(TIPOS_IMAGEN),
});

const storageDocumento = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.DOCS_MAX_MB * 1024 * 1024 },
  fileFilter: crearFiltroMime(TIPOS_DOCUMENTO),
});

// Subir hasta 6 imagenes
export const subirImagenes = [
  storageImagenes.array('imagenes', 6),
  validarMagicBytes(TIPOS_IMAGEN),
];

// Subir un solo documento
export const subirDocumento = [
  storageDocumento.single('documento'),
  validarMagicBytes(TIPOS_DOCUMENTO),
];
