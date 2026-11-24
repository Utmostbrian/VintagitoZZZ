import { SocialPost, SocialLink } from '../models/index.js';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

class SocialService {
  /**
   * Listado publico de publicaciones para la seccion de redes en la landing.
   */
  async listarPublicaciones() {
    return SocialPost.find()
      .sort({ fecha: -1 })
      .limit(12)
      .populate('product_ids', 'titulo sku precio imagenes')
      .lean();
  }

  /**
   * Listado publico de perfiles sociales activos y ordenados.
   */
  async listarPerfiles() {
    return SocialLink.find({ visible: true })
      .sort({ orden: 1 })
      .lean();
  }

  /**
   * Guardar o editar perfil social desde el panel.
   */
  async guardarPerfil(datos) {
    if (datos._id) {
      return SocialLink.findByIdAndUpdate(datos._id, datos, { new: true });
    }
    const nuevo = new SocialLink(datos);
    return nuevo.save();
  }

  /**
   * Sincronizacion periodica con Instagram Graph API si el token existe.
   * Si no hay token, el sistema opera limpiamente en modo manual.
   */
  async sincronizarInstagram() {
    const token = config.INSTAGRAM_ACCESS_TOKEN;
    if (!token) {
      logger.info('Modo manual activo: INSTAGRAM_ACCESS_TOKEN no configurado');
      return { modo: 'manual', sincronizadas: 0 };
    }

    try {
      const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp&access_token=${token}`;
      const respuesta = await fetch(url);
      if (!respuesta.ok) {
        throw new Error(`Fallo consulta Instagram: ${respuesta.statusText}`);
      }

      const datos = await respuesta.json();
      const publicaciones = datos.data || [];

      let sincronizadas = 0;
      for (const item of publicaciones) {
        await SocialPost.findOneAndUpdate(
          { id_externo: item.id },
          {
            $set: {
              plataforma: 'instagram',
              url: item.permalink,
              imagen: item.media_url || item.thumbnail_url,
              texto: item.caption || '',
              fecha: new Date(item.timestamp),
              origen: 'api',
            },
          },
          { upsert: true }
        );
        sincronizadas++;
      }

      return { modo: 'api', sincronizadas };
    } catch (error) {
      logger.error({ error: error.message }, 'Fallo al sincronizar con Instagram API');
      return { modo: 'error', error: error.message };
    }
  }

  /**
   * Vincula prendas publicadas con una publicacion social.
   */
  async vincular(publicacionId, productIds = []) {
    const pub = await SocialPost.findById(publicacionId);
    if (!pub) throw AppError.notFound('Publicacion no encontrada');

    pub.product_ids = productIds;
    await pub.save();
    return pub;
  }
}

export default new SocialService();
