import multer from 'multer';
import crypto from 'node:crypto';
import config from '../config/env.js';
import { detectarTipoArchivo } from '../utils/magicBytes.js';
import AppError from '../utils/AppError.js';

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const TIPOS_DOCUMENTO = ['application/pdf', 'image/jpeg', 'image/png'];

function crearFiltroMime(tiposPermitidos) {
  return (_req, file, cb) => {
    // Pre-filtro por Content-Type declarado; el contenido real se valida en validarMagicBytes
    if (!tiposPermitidos.includes(file.mimetype)) {
      return cb(AppError.unsupportedType(
        `Tipo de archivo no permitido: ${file.mimetype}`
      ));
    }
    cb(null, true);
  };
}

// Corre despues de multer: no confia en la extension ni en el Content-Type declarado.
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

export const subirImagenes = [
  storageImagenes.array('imagenes', 6),
  validarMagicBytes(TIPOS_IMAGEN),
];

export const subirDocumento = [
  storageDocumento.single('documento'),
  validarMagicBytes(TIPOS_DOCUMENTO),
];
