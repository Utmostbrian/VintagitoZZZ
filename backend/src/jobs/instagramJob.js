// Job para sincronizar publicaciones de Instagram
import { SocialService } from '../services/socialService.js';
import logger from '../config/logger.js';

export async function sincronizarInstagram() {
  const log = logger.child({ job: 'sincronizarInstagram' });

  if (!process.env.INSTAGRAM_ACCESS_TOKEN) {
    return;
  }

  try {
    await SocialService.sincronizarInstagram();
    log.info('Sincronizacion de Instagram completada');
  } catch (error) {
    log.error({ err: error }, 'Error al sincronizar Instagram');
  }
}
