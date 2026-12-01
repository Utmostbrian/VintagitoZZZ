import { SocialPost, SocialLink } from '@vintagitozzz/database';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

const SOCIAL_HOSTS = { instagram: 'instagram.com', tiktok: 'tiktok.com' };

function parseSocialUrl(value) {
  let parsedUrl;
  try {
    parsedUrl = new URL(String(value).trim());
  } catch {
    return null;
  }
  const isHost = (host) => parsedUrl.hostname === host || parsedUrl.hostname.endsWith(`.${host}`);
  const plataforma = Object.keys(SOCIAL_HOSTS).find((platform) => isHost(SOCIAL_HOSTS[platform]));
  if (parsedUrl.protocol !== 'https:' || !plataforma) return null;
  const [firstSegment = ''] = parsedUrl.pathname.split('/').filter(Boolean);
  return { url: parsedUrl.href, plataforma, usuario: firstSegment.replace(/^@/, '') };
}

class SocialService {
  /**
   * Publicaciones sociales. product_ids se retorna como IDs puros, no objetos poblados.
   */
  async listarPublicaciones() {
    const posts = await SocialPost.find()
      .sort({ fecha: -1 })
      .limit(12)
      .lean();

    return posts.map((post) => ({
      ...post,
      product_ids: (post.product_ids || []).map((id) => (id._id ? id._id.toString() : id.toString())),
    }));
  }

  async listarPerfiles(incluirOcultos = false) {
    const filter = incluirOcultos ? {} : { visible: true };
    return SocialLink.find(filter)
      .sort({ orden: 1 })
      .lean();
  }

  async crearPerfil(datos) {
    let { url, usuario, plataforma, lema, visible = true, orden } = datos;

    if (url) {
      const parsed = parseSocialUrl(url);
      if (parsed) {
        plataforma = plataforma || parsed.plataforma;
        usuario = usuario || parsed.usuario;
        url = parsed.url;
      }
    }

    if (!plataforma) {
      throw AppError.badRequest('Pega un enlace https de Instagram o TikTok');
    }

    if (!usuario) {
      usuario = 'vintagitozzz';
    }

    if (orden === undefined) {
      orden = (await SocialLink.countDocuments()) + 1;
    }

    const nuevo = new SocialLink({
      plataforma,
      usuario,
      url,
      lema: lema ? String(lema).trim() : '',
      visible: Boolean(visible),
      orden,
    });

    await nuevo.save();
    return nuevo;
  }

  async editarPerfil(id, datos) {
    const perfil = await SocialLink.findById(id);
    if (!perfil) {
      throw AppError.notFound('Perfil social no encontrado');
    }

    if (datos.url) {
      const parsed = parseSocialUrl(datos.url);
      if (parsed) {
        if (parsed.plataforma !== perfil.plataforma) {
          throw AppError.badRequest('Pega un enlace de la misma red que estás editando');
        }
        // La captura retrata la cuenta (Instagram y TikTok no distinguen mayúsculas en el usuario): si el enlace es de otra, la tarjeta muestra el aviso hasta cargar una nueva.
        if (parsed.usuario?.toLowerCase() !== perfil.usuario?.toLowerCase()) perfil.captura = null;
        perfil.url = parsed.url;
        perfil.usuario = parsed.usuario || perfil.usuario;
      } else {
        throw AppError.badRequest('Pega un enlace https de Instagram o TikTok');
      }
    }

    if (datos.lema !== undefined) perfil.lema = String(datos.lema).trim();
    if (datos.usuario !== undefined) perfil.usuario = String(datos.usuario).trim();
    if (datos.visible !== undefined) perfil.visible = Boolean(datos.visible);
    if (datos.orden !== undefined) perfil.orden = Number(datos.orden);

    await perfil.save();
    return perfil;
  }

  async eliminarPerfil(id) {
    const perfil = await SocialLink.findByIdAndDelete(id);
    if (!perfil) throw AppError.notFound('Perfil social no encontrado');
    return true;
  }

  async vincular(id, productIds) {
    const post = await SocialPost.findById(id);
    if (!post) throw AppError.notFound('Publicación no encontrada');

    post.product_ids = productIds;
    await post.save();
    return post;
  }

  // Sin token de Instagram el sistema opera en modo manual.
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
          { upsert: true },
        );
        sincronizadas += 1;
      }

      return { modo: 'api', sincronizadas };
    } catch (err) {
      logger.error({ error: err.message }, 'Fallo sincronizacion automatica con Instagram');
      return { modo: 'manual', sincronizadas: 0 };
    }
  }
}

export default new SocialService();
