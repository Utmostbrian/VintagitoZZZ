import { SiteContent } from '../models/SiteContent.js';
import { SocialLink } from '../models/SocialLink.js';
import { uploadPublicImage } from '../utils/cloudinaryHelper.js';
import { ValidationError } from '../errors/index.js';
import { logger } from '../config/logger.js';

export class SitioService {
  /**
   * Obtiene las imágenes de la landing por bloque y perfiles sociales visibles (RF-12, RF-26)
   */
  static async obtener() {
    const [contenidos, redes] = await Promise.all([
      SiteContent.find().lean(),
      SocialLink.find({ visible: true }).sort({ orden: 1 }).lean()
    ]);

    const bloques = {};
    contenidos.forEach(c => {
      bloques[c.bloque] = {
        public_id: c.cloudinary_public_id,
        texto_alternativo: c.texto_alternativo,
        actualizado_en: c.updatedAt
      };
    });

    return {
      bloques,
      redes_sociales: redes
    };
  }

  /**
   * Reemplaza la imagen de un bloque de la landing en Cloudinary (RF-26)
   */
  static async cambiarImagen(bloque, archivo, textoAlternativo, usuarioId) {
    if (!textoAlternativo || !textoAlternativo.trim()) {
      throw new ValidationError('El texto alternativo es obligatorio para accesibilidad (RNF-04)');
    }

    // Subir a Cloudinary carpeta site
    const publicId = `site_${bloque}_${Date.now()}`;
    const uploadResult = await uploadPublicImage(archivo.buffer, 'site', publicId);

    const contenido = await SiteContent.findOneAndUpdate(
      { bloque },
      {
        $set: {
          cloudinary_public_id: uploadResult.public_id,
          texto_alternativo: textoAlternativo.trim(),
          actualizado_por: usuarioId
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    logger.info({ bloque, publicId: uploadResult.public_id }, 'Imagen de landing actualizada');
    return contenido;
  }
}
