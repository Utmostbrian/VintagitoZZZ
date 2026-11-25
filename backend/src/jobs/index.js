import cron from 'node-cron';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { sincronizarInstagram } from './instagramJob.js';
import { publicarProductosProgramados } from './publicacionJob.js';
import { liberarReservasExpiradas } from './reservaJob.js';
import { recalcularSegmentos } from './segmentoJob.js';
import { renovarTokenInstagram } from './tokenRenovacionJob.js';

const hasInstagramToken = () => Boolean(config.INSTAGRAM_ACCESS_TOKEN);

const JOBS = [
  { name: 'liberarReservasExpiradas', schedule: '* * * * *', run: liberarReservasExpiradas },
  { name: 'publicarProductosProgramados', schedule: '* * * * *', run: publicarProductosProgramados },
  { name: 'recalcularSegmentos', schedule: '0 3 * * *', run: recalcularSegmentos },
  { name: 'sincronizarInstagram', schedule: '0 * * * *', run: sincronizarInstagram, enabled: hasInstagramToken },
  { name: 'renovarTokenInstagram', schedule: '0 2 * * 0', run: renovarTokenInstagram, enabled: hasInstagramToken },
];

async function runSafely({ name, run }) {
  try {
    await run();
  } catch (error) {
    logger.error({ err: error, job: name }, 'El job falló');
  }
}

/** Programa los jobs habilitados y los devuelve para detenerlos al cerrar el proceso. */
export function startJobs() {
  return JOBS.filter(({ enabled = () => true }) => enabled()).map((job) => {
    logger.info({ job: job.name, cron: job.schedule }, 'Job programado');
    // noOverlap: si una corrida tarda más que el intervalo, la siguiente se salta en vez de solaparse.
    return cron.schedule(job.schedule, () => runSafely(job), { name: job.name, noOverlap: true });
  });
}
