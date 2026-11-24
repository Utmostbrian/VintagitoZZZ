import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/database.js';
import { logger } from './config/logger.js';
import { initializeJobs } from './jobs/index.js';

let server;

async function startServer() {
  try {
    // 1. Conectar a MongoDB Atlas M0
    await connectDB();

    // 2. Inicializar jobs en segundo plano (minuto, instagram, segmentos)
    if (env.NODE_ENV !== 'test') {
      initializeJobs();
    }

    // 3. Levantar servidor HTTP
    server = app.listen(env.PORT, () => {
      logger.info(`🚀 Servidor VintagitoZZZ Core API escuchando en puerto ${env.PORT} [Entorno: ${env.NODE_ENV}]`);
    });
  } catch (error) {
    logger.fatal({ error: error.message }, 'Fallo crítico al iniciar el servidor');
    process.exit(1);
  }
}

// Cierre graceful
async function gracefulShutdown(signal) {
  logger.info(`Señal ${signal} recibida. Cerrando servidor ordenadamente...`);
  if (server) {
    server.close(async () => {
      logger.info('Servidor HTTP cerrado.');
      await disconnectDB();
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

startServer();
