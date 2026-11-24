import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

// autoIndex y autoCreate desactivados: las migraciones de @vintagitozzz/database son dueñas
// de colecciones e índices (npm run migrate en la carpeta database/ del monorepo).
// sanitizeFilter se aplica por consulta (no global) porque global convierte en literales los $in.
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);
mongoose.set('strictQuery', true);

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  try {
    // Holgado porque Render Free despierta en frío (TRD §7).
    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DB,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 15_000,
    });

    logger.info(
      `✅ Conectado a MongoDB [DB: ${mongoose.connection.name}]`,
    );
    return mongoose.connection;
  } catch (error) {
    logger.error({ err: error.message }, '❌ Error al conectar con MongoDB');
    throw error;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('Desconectado de MongoDB');
}

/** Estado de la base para GET /health (TRD §4). */
export async function pingDB() {
  if (mongoose.connection.readyState !== 1) return { ok: false, estado: 'desconectado' };
  try {
    await mongoose.connection.db.admin().command({ ping: 1 });
    return { ok: true, estado: 'conectado' };
  } catch {
    return { ok: false, estado: 'sin_respuesta' };
  }
}

export const isDbConnected = () => mongoose.connection.readyState === 1;
