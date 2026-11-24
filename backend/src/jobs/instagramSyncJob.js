import { SocialService } from '../services/SocialService.js';
import { InstagramClient } from '../integrations/instagram/instagramClient.js';
import { logger } from '../config/logger.js';

export async function executeInstagramSyncJob() {
  try {
    await SocialService.sincronizarInstagram();
  } catch (error) {
    logger.warn({ error: error.message }, 'No se pudo sincronizar publicaciones con Instagram');
  }
}

export async function executeInstagramTokenRefreshJob() {
  try {
    await InstagramClient.renovarToken();
  } catch (error) {
    logger.error({ error: error.message }, 'Error al renovar token de Instagram');
  }
}
