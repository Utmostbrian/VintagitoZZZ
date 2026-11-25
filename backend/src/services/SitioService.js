import { SiteContent, SocialLink } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { MEDIA_FOLDERS, uploadToCloudinary } from './mediaStorage.js';

class SitioService {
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

  // Exige texto alternativo para accesibilidad (RNF-04).
  async cambiarImagen(bloque, archivo, textoAlternativo, usuarioId) {
    if (!archivo || !archivo.buffer) {
      throw AppError.badRequest('Archivo de imagen requerido');
    }

    if (!textoAlternativo || !textoAlternativo.trim()) {
      throw AppError.badRequest('El texto alternativo es obligatorio para la accesibilidad');
    }

    const resultado = await uploadToCloudinary(archivo.buffer, { folder: MEDIA_FOLDERS.site });

    const doc = await SiteContent.findOneAndUpdate(
      { bloque },
      {
        $set: {
          cloudinary_public_id: resultado.public_id,
          texto_alternativo: textoAlternativo.trim(),
          actualizado_por: usuarioId,
        },
      },
      { upsert: true, new: true },
    );

    return doc;
  }
}

export default new SitioService();
