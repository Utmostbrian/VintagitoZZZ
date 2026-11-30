import { BusinessDocument, MAX_DOCUMENT_CATEGORY_LENGTH } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import config from '../config/env.js';
import cloudinary from '../config/cloudinary.js';
import logger from '../config/logger.js';
import { MEDIA_FOLDERS, uploadToCloudinary } from './mediaStorage.js';

const isBlank = (value) => value === undefined || value === null || String(value).trim() === '';

function expenseFrom(datos) {
  if (isBlank(datos.monto) && isBlank(datos.categoria)) {
    return { monto: null, categoria: null };
  }
  if (isBlank(datos.monto) || isBlank(datos.categoria)) {
    throw AppError.unprocessable('Para registrar un gasto, indica monto y categoría', { campos: ['monto', 'categoria'] });
  }
  const monto = Number(datos.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    throw AppError.unprocessable('El monto debe ser un número mayor a 0', { campos: ['monto'] });
  }
  const categoria = String(datos.categoria).trim();
  if (categoria.length > MAX_DOCUMENT_CATEGORY_LENGTH) {
    throw AppError.unprocessable(`La categoría admite hasta ${MAX_DOCUMENT_CATEGORY_LENGTH} caracteres`, { campos: ['categoria'] });
  }
  return { monto, categoria };
}

class DocumentoService {
  /**
   * Sube un documento privado a Cloudinary con type: "authenticated".
   */
  async subir(archivo, datos, usuarioId) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo requerido');
    }

    const { monto, categoria } = expenseFrom(datos);

    // El middleware de subida ya verificó el tipo real por sus magic bytes.
    const resultadoCloudinary = await uploadToCloudinary(archivo.buffer, {
      folder: MEDIA_FOLDERS.documents,
      type: 'authenticated',
      resourceType: archivo.detectedMime === 'application/pdf' ? 'raw' : 'image',
    });

    const nuevoDocumento = new BusinessDocument({
      tipo: datos.tipo || 'otro',
      cloudinary_public_id: resultadoCloudinary.public_id,
      resource_type: resultadoCloudinary.resource_type,
      nombre_original: archivo.originalname,
      tamano: archivo.size,
      fecha_documento: datos.fecha_documento ? new Date(datos.fecha_documento) : new Date(),
      pedido_id: datos.pedido_id || null,
      product_id: datos.product_id || null,
      notas: datos.notas || '',
      monto,
      categoria,
      subido_por: usuarioId,
    });

    await nuevoDocumento.save();
    return nuevoDocumento;
  }

  async listar(filtros = {}) {
    const { tipo, desde, hasta } = filtros;
    const query = {};

    if (tipo) query.tipo = tipo;
    if (desde || hasta) {
      query.fecha_documento = {};
      if (desde) query.fecha_documento.$gte = new Date(desde);
      if (hasta) query.fecha_documento.$lte = new Date(hasta);
    }

    return BusinessDocument.find(query)
      .sort({ fecha_documento: -1 })
      .populate('subido_por', 'nombre email')
      .populate('pedido_id', 'codigo_orden total')
      .lean();
  }

  async generarUrlFirmada(id) {
    const doc = await BusinessDocument.findById(id);
    if (!doc) {
      throw AppError.notFound('Documento no encontrado');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + config.DOCS_URL_TTL_SEC;

    const urlFirmada = cloudinary.utils.private_download_url(
      doc.cloudinary_public_id,
      doc.resource_type === 'raw' ? 'pdf' : 'jpg',
      {
        resource_type: doc.resource_type,
        type: 'authenticated',
        expires_at: expiresAt,
      },
    );

    return {
      url: urlFirmada,
      expira_en_segundos: config.DOCS_URL_TTL_SEC,
      documento: doc,
    };
  }

  async eliminar(id) {
    const doc = await BusinessDocument.findById(id);
    if (!doc) throw AppError.notFound('Documento no encontrado');

    try {
      const res = await cloudinary.uploader.destroy(doc.cloudinary_public_id, {
        type: 'authenticated',
        resource_type: doc.resource_type,
      });

      if (res && res.result && res.result !== 'ok' && res.result !== 'not found') {
        throw new Error(`Cloudinary devolvió: ${res.result}`);
      }
    } catch (error) {
      logger.error({ err: error, id, public_id: doc.cloudinary_public_id }, 'Error al eliminar archivo en Cloudinary');
      throw AppError.badGateway('No fue posible eliminar el archivo en Cloudinary. El documento permanece para reintento.');
    }

    await BusinessDocument.findByIdAndDelete(id);
    return true;
  }
}

export default new DocumentoService();
