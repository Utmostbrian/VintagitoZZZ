import cron from 'node-cron';
import mongoose from 'mongoose';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { sincronizarInstagram } from './instagramJob.js';
import { entrenarPrediccion } from './prediccionJob.js';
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
  { name: 'entrenarPrediccion', schedule: '0 4 * * 1', run: entrenarPrediccion, enabled: () => config.FEATURE_PREDICCION },
];

/** Lock distribuido sobre MongoDB para evitar corridas simultáneas si hay varias instancias. */
export async function acquireLock(jobName, leaseMs = 55000) {
  try {
    if (!mongoose.connection?.db) return true;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + leaseMs);
    const col = mongoose.connection.db.collection('job_locks');
    const result = await col.findOneAndUpdate(
      {
        _id: jobName,
        $or: [
          { locked_until: { $lt: now } },
          { locked_until: null },
          { locked_until: { $exists: false } },
        ],
      },
      {
        $set: {
          locked_until: expiresAt,
          last_started_at: now,
          status: 'running',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    return Boolean(result);
  } catch {
    return false;
  }
}

async function releaseLock(jobName, status = 'completed', error = null) {
  try {
    if (!mongoose.connection?.db) return;
    const now = new Date();
    const col = mongoose.connection.db.collection('job_locks');
    await col.updateOne(
      { _id: jobName },
      {
        $set: {
          locked_until: now,
          last_finished_at: now,
          status,
          ...(error && { last_error: error.message }),
        },
      },
    );
  } catch {
    // No interrumpir el proceso
  }
}

async function runSafely({ name, run }) {
  const acquired = await acquireLock(name);
  if (!acquired) {
    logger.debug({ job: name }, 'Job omitido: otra instancia tiene el bloqueo activo');
    return;
  }

  try {
    await run();
    await releaseLock(name, 'completed');
  } catch (error) {
    logger.error({ err: error, job: name }, 'El job falló');
    await releaseLock(name, 'failed', error);
  }
}

/** Programa los jobs habilitados y los devuelve para detenerlos al cerrar el proceso. */
export function startJobs() {
  const enabledJobs = JOBS.filter(({ enabled = () => true }) => enabled());

  // Ejecución inmediata al arrancar para recuperar expiraciones/publicaciones tras reinicio o suspensión en Render
  const startupJobs = enabledJobs.filter((j) =>
    ['liberarReservasExpiradas', 'publicarProductosProgramados'].includes(j.name),
  );
  startupJobs.forEach((job) => {
    runSafely(job).catch((err) => logger.error({ err, job: job.name }, 'Fallo en corrida inicial'));
  });

  return enabledJobs.map((job) => {
    logger.info({ job: job.name, cron: job.schedule }, 'Job programado');
    // noOverlap: si una corrida tarda más que el intervalo, la siguiente se salta en vez de solaparse.
    return cron.schedule(job.schedule, () => runSafely(job), { name: job.name, noOverlap: true });
  });
}
