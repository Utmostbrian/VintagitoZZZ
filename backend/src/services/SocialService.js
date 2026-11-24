import { SocialPost } from '../models/SocialPost.js';
import { SocialLink } from '../models/SocialLink.js';
import { InstagramClient } from '../integrations/instagram/instagramClient.js';
import { NotFoundError } from '../errors/index.js';
import { logger } from '../config/logger.js';

export class SocialService {
  /**
   * Lista las últimas publicaciones guardadas en la base de datos (RF-13)
   */
  static async listarPublicaciones() {
    return SocialPost.find()
      .sort({ fecha: -1 })
      .limit(12)
      .populate('product_ids', 'sku titulo precio imagenes estado_stock')
      .lean();
  }

  /**
   * Lista los perfiles sociales visibles en su orden configurado (RF-28)
   */
  static async listarPerfiles() {
    return SocialLink.find({ visible: true })
      .sort({ orden: 1 })
      .lean();
  }

  /**
   * Crea o edita un perfil social (RF-28)
   */
  static async guardarPerfil(datos, id = null) {
    if (id) {
      const link = await SocialLink.findByIdAndUpdate(id, datos, { new: true });
      if (!link) throw new NotFoundError('Perfil social no encontrado');
      return link;
    }
    return SocialLink.create(datos);
  }

  /**
   * Sincroniza publicaciones desde la API de Instagram Graph API (TRD 4.5)
   */
  static async sincronizarInstagram() {
    const publicacionesApi = await InstagramClient.obtenerPublicaciones();
    let creadas = 0;

    for (const post of publicacionesApi) {
      const existe = await SocialPost.findOne({ id_externo: post.id_externo });
      if (!existe) {
        await SocialPost.create(post);
        creadas++;
      }
    }

    logger.info({ nuevas: creadas }, 'Sincronización con Instagram completada');
    return { nuevas: creadas };
  }

  /**
   * Vincula una publicación social con una o varias prendas del catálogo (RF-14)
   */
  static async vincular(publicacionId, productIds = []) {
    const post = await SocialPost.findById(publicacionId);
    if (!post) {
      throw new NotFoundError('Publicación no encontrada');
    }

    post.product_ids = productIds;
    await post.save();
    return post;
  }
}
