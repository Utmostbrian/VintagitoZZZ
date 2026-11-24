import cron from 'node-cron';
import logger from '../config/logger.js';
import { liberarReservasExpiradas } from './reservaJob.js';
import { publicarProductosProgramados } from './publicacionJob.js';
import { recalcularSegmentos } from './segmentoJob.js';
import { sincronizarInstagram } from './instagramJob.js';
import { renovarTokenInstagram } from './tokenRenovacionJob.js';

const jobs = [
  {
    nombre: 'liberarReservasExpiradas',
    expresion: '* * * * *',
    funcion: liberarReservasExpiradas
  },
  {
    nombre: 'publicarProductosProgramados',
    expresion: '* * * * *',
    funcion: publicarProductosProgramados
  },
  {
    nombre: 'recalcularSegmentos',
    expresion: '0 3 * * *',
    funcion: recalcularSegmentos
  },
  {
    nombre: 'sincronizarInstagram',
    expresion: '0 * * * *',
    funcion: sincronizarInstagram
  },
  {
    nombre: 'renovarTokenInstagram',
    expresion: '0 2 * * 0',
    funcion: renovarTokenInstagram
  }
];

export function iniciarJobs() {
  for (const job of jobs) {
    cron.schedule(job.expresion, async () => {
      try {
        await job.funcion();
      } catch (error) {
        logger.error(
          { err: error, job: job.nombre },
          `Error no controlado en job ${job.nombre}`
        );
      }
    });

    logger.info({ job: job.nombre, cron: job.expresion }, 'Job programado');
  }
}
