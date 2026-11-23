import mongoose from 'mongoose';
import { readRequired } from './env.js';

// Las migraciones son las dueñas de colecciones e índices: Mongoose no los crea ni los borra.
// sanitizeFilter se pide por consulta, porque global convierte en literales los $in del servidor.
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);
mongoose.set('strictQuery', true);

/** Conexión única del Core API a MongoDB Atlas (TRD v1.4 §2). Reutiliza la abierta. */
export async function connect({ uri = readRequired('MONGODB_URI'), dbName = readRequired('MONGODB_DB') } = {}) {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  // Holgado porque Render Free despierta en frío (TRD v1.4 §7).
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 15_000, maxPoolSize: 10 });
  return mongoose.connection;
}

export const disconnect = () => mongoose.disconnect();

/** Estado de la base para GET /health (TRD §4). */
export async function ping() {
  if (mongoose.connection.readyState !== 1) return { ok: false, estado: 'desconectado' };
  try {
    await mongoose.connection.db.admin().command({ ping: 1 });
    return { ok: true, estado: 'conectado' };
  } catch {
    return { ok: false, estado: 'sin_respuesta' };
  }
}
