import cron from 'node-cron';
import { executeMinuteJob } from './minuteJob.js';
import { executeInstagramSyncJob, executeInstagramTokenRefreshJob } from './instagramSyncJob.js';
import { executeSegmentsJob } from './segmentsJob.js';
import { logger } from '../config/logger.js';

export function initializeJobs() {
  logger.info('⏰ Inicializando tareas programadas (Background Jobs)...');

  // Job cada minuto: liberaciones de reservas expiradas y publicaciones programadas (TRD 4.2)
  cron.schedule('* * * * *', async () => {
    await executeMinuteJob();
  });

  // Job cada hora: sincronización con publicaciones de Instagram
  cron.schedule('0 * * * *', async () => {
    await executeInstagramSyncJob();
  });

  // Job semanal (domingos a las 3:00 AM): renovación de token de larga duración de Instagram
  cron.schedule('0 3 * * 0', async () => {
    await executeInstagramTokenRefreshJob();
  });

  // Job diario (a las 2:00 AM): recálculo de segmentos de clientes RFM
  cron.schedule('0 2 * * *', async () => {
    await executeSegmentsJob();
  });

  logger.info('✅ Tareas programadas iniciadas');
}
