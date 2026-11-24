import { BusinessDocument } from '../models/index.js';
import {
  uploadAuthenticatedDoc,
  generateSignedDownloadUrl,
  deleteFromCloudinary
} from '../utils/cloudinaryHelper.js';
import { NotFoundError } from '../errors/index.js';
import { logger } from '../config/logger.js';

export class DocumentoService {
  /**
   * Sube un documento privado a Cloudinary con acceso autenticado (type: 'authenticated') (RF-20, TRD 4.7)
   */
  static async subir(archivo, metadatos, usuarioId) {
    const isPdf = archivo.detectedMime === 'application/pdf';

    // Subir a Cloudinary como recurso autenticado privado
    const uploadResult = await uploadAuthenticatedDoc(archivo.buffer, archivo.originalname, isPdf);

    const doc = await BusinessDocument.create({
      tipo: metadatos.tipo,
      cloudinary_public_id: uploadResult.public_id,
      resource_type: uploadResult.resource_type,
      nombre_original: archivo.originalname,
      tamano: archivo.size,
      fecha_documento: metadatos.fecha_documento || new Date(),
      pedido_id: metadatos.pedido_id || null,
      product_id: metadatos.product_id || null,
      notas: metadatos.notas || '',
      subido_por: usuarioId
    });

    logger.info({ id: doc._id, tipo: doc.tipo }, 'Documento privado cargado en Cloudinary');
    return doc;
  }

  /**
   * Lista documentos privados con filtros por tipo, fecha o pedido/prenda
   */
  static async listar(filtros = {}) {
    const { tipo, desde, hasta, pedido_id, product_id } = filtros;
    const query = {};

    if (tipo) query.tipo = tipo;
    if (pedido_id) query.pedido_id = pedido_id;
    if (product_id) query.product_id = product_id;

    if (desde || hasta) {
      query.fecha_documento = {};
      if (desde) query.fecha_documento.$gte = new Date(desde);
      if (hasta) query.fecha_documento.$lte = new Date(hasta);
    }

    return BusinessDocument.find(query)
      .sort({ fecha_documento: -1 })
      .populate('subido_por', 'nombre email')
      .populate('pedido_id', 'codigo_orden total')
      .populate('product_id', 'sku titulo')
      .lean();
  }

  /**
   * Genera URL firmada temporal con expiración de 5 minutos (TRD 4.7)
   */
  static async generarUrlFirmada(id) {
    const doc = await BusinessDocument.findById(id);
    if (!doc) {
      throw new NotFoundError('Documento no encontrado');
    }

    const { url, expiraEnSegundos, expiraA } = generateSignedDownloadUrl(
      doc.cloudinary_public_id,
      doc.resource_type
    );

    return {
      documento_id: doc._id,
      nombre_original: doc.nombre_original,
      tipo: doc.tipo,
      url_descarga_firmada: url,
      expira_en_segundos: expiraEnSegundos,
      expira_a: expiraA
    };
  }

  /**
   * Elimina un documento de Cloudinary y de la base de datos
   */
  static async eliminar(id) {
    const doc = await BusinessDocument.findById(id);
    if (!doc) {
      throw new NotFoundError('Documento no encontrado para eliminar');
    }

    await deleteFromCloudinary(doc.cloudinary_public_id, doc.resource_type, 'authenticated');
    await BusinessDocument.findByIdAndDelete(id);

    logger.info({ id }, 'Documento privado eliminado con éxito');
    return true;
  }
}
