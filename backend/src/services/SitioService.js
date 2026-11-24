import { SiteContent, SocialLink } from '../models/index.js';
import cloudinary from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';
import { v4 as uuidv4 } from 'uuid';

class SitioService {
  /**
   * Obtiene la configuracion visual de la landing: bloques de imagenes y redes visibles.
   */
  async obtener() {
    const [bloques, redes] = await Promise.all([
      SiteContent.find().lean(),
      SocialLink.find({ visible: true }).sort({ orden: 1 }).lean(),
    ]);

    const contenido = {};
    for (const b of bloques) {
      contenido[b.bloque] = {
        public_id: b.cloudinary_public_id,
        texto_alternativo: b.texto_alternativo,
      };
    }

    return {
      bloques: contenido,
      redes_sociales: redes,
    };
  }

  /**
   * Reemplaza la imagen de un bloque de la landing en Cloudinary (public).
   * Requiere texto alternativo estricto para accesibilidad (RNF-04).
   */
  async cambiarImagen(bloque, archivo, textoAlternativo, usuarioId) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo de imagen requerido');
    }

    if (!textoAlternativo || !textoAlternativo.trim()) {
      throw AppError.badRequest('El texto alternativo es obligatorio para la accesibilidad');
    }

    const uniqueId = uuidv4();
    const resultado = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'vintagitozzz/site',
          public_id: uniqueId,
          type: 'upload',
          resource_type: 'image',
        },
        (error, res) => {
          if (error) return reject(new AppError(500, 'ERROR_CLOUDINARY', 'Fallo al subir imagen de sitio'));
          resolve(res);
        }
      );
      uploadStream.end(archivo.buffer);
    });

    const doc = await SiteContent.findOneAndUpdate(
      { bloque },
      {
        $set: {
          cloudinary_public_id: resultado.public_id,
          texto_alternativo: textoAlternativo.trim(),
          actualizado_por: usuarioId,
        },
      },
      { upsert: true, new: true }
    );

    return doc;
  }
}

export default new SitioService();
