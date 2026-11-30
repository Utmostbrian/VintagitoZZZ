import { randomUUID } from 'node:crypto';
import multer from 'multer';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { detectFileType } from '../utils/magicBytes.js';

const BYTES_PER_MB = 1024 * 1024;
const MAX_PRODUCT_IMAGES = 6;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const CSV_TYPES = ['text/csv', 'application/vnd.ms-excel'];

const memoryUpload = ({ maxMb, allowedTypes }) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxMb * BYTES_PER_MB },
  // Filtro rápido por el Content-Type declarado; verifyContent revisa el contenido real.
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.includes(file.mimetype)) return callback(AppError.unsupportedType());
    callback(null, true);
  },
});

/** Rechaza un archivo cuyo contenido no es del tipo permitido y le da un nombre aleatorio. */
const verifyContent = (allowedTypes) => (req, _res, next) => {
  let files = [];
  if (Array.isArray(req.files)) {
    files = req.files;
  } else if (req.files && typeof req.files === 'object') {
    files = Object.values(req.files).flat();
  } else if (req.file) {
    files = [req.file];
  }

  for (const file of files) {
    const detected = detectFileType(file.buffer);
    if (!detected || !allowedTypes.includes(detected.mime)) {
      return next(AppError.unsupportedType('El contenido del archivo no corresponde a un tipo permitido'));
    }
    file.originalname = `${randomUUID()}.${detected.extension}`;
    file.detectedMime = detected.mime;
  }
  next();
};

const imageUpload = memoryUpload({ maxMb: config.UPLOAD_MAX_MB, allowedTypes: IMAGE_TYPES });
const documentUpload = memoryUpload({ maxMb: config.DOCS_MAX_MB, allowedTypes: DOCUMENT_TYPES });

export const uploadProductImages = [imageUpload.array('imagenes', MAX_PRODUCT_IMAGES), verifyContent(IMAGE_TYPES)];
export const uploadSingleProductImage = [imageUpload.single('archivo'), verifyContent(IMAGE_TYPES)];
export const uploadSiteImage = [
  imageUpload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'imagen', maxCount: 1 }]),
  (req, _res, next) => {
    if (req.files?.archivo?.[0]) req.file = req.files.archivo[0];
    else if (req.files?.imagen?.[0]) req.file = req.files.imagen[0];
    next();
  },
  verifyContent(IMAGE_TYPES),
];
export const uploadDocument = [
  documentUpload.fields([{ name: 'archivo', maxCount: 1 }, { name: 'documento', maxCount: 1 }]),
  (req, _res, next) => {
    if (req.files?.archivo?.[0]) req.file = req.files.archivo[0];
    else if (req.files?.documento?.[0]) req.file = req.files.documento[0];
    next();
  },
  verifyContent(DOCUMENT_TYPES),
];
// Un CSV no tiene magic bytes: se valida al parsearlo en ReporteService.
export const uploadSalesCsv = memoryUpload({ maxMb: config.DOCS_MAX_MB, allowedTypes: CSV_TYPES }).single('archivo');
