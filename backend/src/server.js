import { connect, disconnect } from '@vintagitozzz/database';
import app from './app.js';
import config from './config/env.js';
import logger from './config/logger.js';
import { startJobs } from './jobs/index.js';

// Render envía SIGTERM y espera unos segundos antes de matar el proceso.
const SHUTDOWN_TIMEOUT_MS = 10_000;

function exitOnStartupError(error) {
  logger.fatal({ err: error }, 'No se pudo iniciar el Core API');
  process.exit(1);
}

function listenForShutdown(server, jobs) {
  const shutdown = (signal) => {
    logger.info({ signal }, 'Cerrando el Core API');
    jobs.forEach((job) => job.stop());
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await disconnect();
      process.exit(0);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

async function start() {
  await connect({ uri: config.MONGODB_URI, dbName: config.MONGODB_DB });
  const jobs = startJobs();
  const server = app.listen(config.PORT, (error) => {
    if (error) return exitOnStartupError(error);
    logger.info({ port: config.PORT, env: config.NODE_ENV }, 'Core API escuchando');
  });
  listenForShutdown(server, jobs);
}

start().catch(exitOnStartupError);
