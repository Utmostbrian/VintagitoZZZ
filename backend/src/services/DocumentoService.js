import { Document } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import cloudinary from '../config/cloudinary.js';
import { detectarTipoArchivo } from '../utils/magicBytes.js';
import { v4 as uuidv4 } from 'uuid';

class DocumentoService {
  /**
   * Sube un documento privado a Cloudinary con type: "authenticated".
   */
  async subir(archivo, datos, usuarioId) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo requerido');
    }

    const deteccion = detectarTipoArchivo(archivo.buffer);
    if (!deteccion) {
      throw AppError.unsupportedType('Tipo de archivo no permitido. Solo se aceptan PDF, JPEG o PNG verificados');
    }

    const publicId = `vintagitozzz/documents/${uuidv4()}`;

    const resultadoCloudinary = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'vintagitozzz/documents',
          public_id: publicId.replace('vintagitozzz/documents/', ''),
          type: 'authenticated',
          resource_type: deteccion.mime === 'application/pdf' ? 'raw' : 'image',
        },
        (error, result) => {
          if (error) return reject(new AppError(500, 'ERROR_CLOUDINARY', 'Fallo al subir documento privado'));
          resolve(result);
        }
      );
      uploadStream.end(archivo.buffer);
    });

    const nuevoDocumento = new Document({
      tipo: datos.tipo || 'otro',
      cloudinary_public_id: resultadoCloudinary.public_id,
      resource_type: resultadoCloudinary.resource_type,
      nombre_original: archivo.originalname,
      tamano: archivo.size,
      fecha_documento: datos.fecha_documento ? new Date(datos.fecha_documento) : new Date(),
      pedido_id: datos.pedido_id || null,
      product_id: datos.product_id || null,
      notas: datos.notas || '',
      subido_por: usuarioId,
    });

    await nuevoDocumento.save();
    return nuevoDocumento;
  }

  /**
   * Listado de documentos para la seccion Finanzas del panel.
   */
  async listar(filtros = {}) {
    const { tipo, desde, hasta } = filtros;
    const query = {};

    if (tipo) query.tipo = tipo;
    if (desde || hasta) {
      query.fecha_documento = {};
      if (desde) query.fecha_documento.$gte = new Date(desde);
      if (hasta) query.fecha_documento.$lte = new Date(hasta);
    }

    return Document.find(query)
      .sort({ fecha_documento: -1 })
      .populate('subido_por', 'nombre email')
      .populate('pedido_id', 'codigo_orden total')
      .lean();
  }

  /**
   * Genera una URL firmada de descarga temporal con 5 minutos de validez (300 segundos).
   */
  async generarUrlFirmada(id) {
    const doc = await Document.findById(id);
    if (!doc) {
      throw AppError.notFound('Documento no encontrado');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 minutos

    const urlFirmada = cloudinary.utils.private_download_url(
      doc.cloudinary_public_id,
      doc.resource_type === 'raw' ? 'pdf' : 'jpg',
      {
        resource_type: doc.resource_type,
        type: 'authenticated',
        expires_at: expiresAt,
      }
    );

    return {
      url: urlFirmada,
      expira_en_segundos: 300,
      documento: doc,
    };
  }

  /**
   * Elimina un documento de Cloudinary y de la base de datos.
   */
  async eliminar(id) {
    const doc = await Document.findById(id);
    if (!doc) throw AppError.notFound('Documento no encontrado');

    try {
      await cloudinary.uploader.destroy(doc.cloudinary_public_id, {
        type: 'authenticated',
        resource_type: doc.resource_type,
      });
    } catch (_err) {
      // Continuar eliminacion en BD
    }

    await Document.findByIdAndDelete(id);
    return true;
  }
}

export default new DocumentoService();
