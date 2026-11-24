import app from './app.js';
import config from './config/env.js';
import logger from './config/logger.js';
import { conectarDB, desconectarDB } from './config/database.js';
import { iniciarJobs } from './jobs/index.js';

async function iniciarServidor() {
  await conectarDB();

  // Iniciar tareas programadas de fondo
  iniciarJobs();

  const server = app.listen(config.PORT, () => {
    logger.info(`Servidor Core API escuchando en el puerto ${config.PORT} [${config.NODE_ENV}]`);
  });

  // Cierre controlado ante senales de terminacion
  const cierreGracioso = async (signal) => {
    logger.info(`Senal ${signal} recibida. Cerrando servidor de forma ordenada...`);
    server.close(async () => {
      logger.info('Servidor HTTP cerrado.');
      await desconectarDB();
      process.exit(0);
    });

    // Forzar salida si tarda mas de 10 segundos
    setTimeout(() => {
      logger.error('Forzando cierre del proceso tras tiempo de espera');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => cierreGracioso('SIGTERM'));
  process.on('SIGINT', () => cierreGracioso('SIGINT'));
}

iniciarServidor();
