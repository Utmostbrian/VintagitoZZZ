import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

export class InstagramClient {
  /**
   * Obtiene publicaciones recientes de Instagram Graph API si hay token configurado
   */
  static async obtenerPublicaciones() {
    if (!env.INSTAGRAM_ACCESS_TOKEN) {
      logger.debug('Modo manual de Instagram activo (sin INSTAGRAM_ACCESS_TOKEN)');
      return [];
    }

    try {
      const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp&access_token=${env.INSTAGRAM_ACCESS_TOKEN}`;
      const res = await fetch(url);
      if (!res.ok) {
        logger.warn({ status: res.status }, 'Fallo al consultar la API de Instagram');
        return [];
      }
      const data = await res.json();
      return (data.data || []).map(post => ({
        id_externo: post.id,
        url: post.permalink,
        imagen: post.media_url || post.thumbnail_url || '',
        texto: post.caption || '',
        fecha: new Date(post.timestamp),
        origen: 'api'
      }));
    } catch (err) {
      logger.warn({ error: err.message }, 'Excepción al conectar con la API de Instagram');
      return [];
    }
  }

  /**
   * Renueva el token de larga duración de Instagram (60 días de validez)
   */
  static async renovarToken() {
    if (!env.INSTAGRAM_ACCESS_TOKEN) return;

    try {
      const url = `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${env.INSTAGRAM_ACCESS_TOKEN}`;
      const res = await fetch(url);
      if (!res.ok) {
        logger.warn({ status: res.status }, 'Fallo al renovar token de Instagram');
        return;
      }
      const data = await res.json();
      logger.info({ expiraEn: data.expires_in }, '✅ Token de Instagram renovado con éxito');
    } catch (err) {
      logger.error({ error: err.message }, 'Error crítico al renovar token de Instagram');
    }
  }
}
