import logger from '../config/logger.js';
import SocialService from '../services/SocialService.js';

export async function sincronizarInstagram() {
  await SocialService.sincronizarInstagram();
  logger.info({ job: 'sincronizarInstagram' }, 'Sincronización de Instagram completada');
}
