import mongoose from 'mongoose';
import config from './env.js';
import logger from './logger.js';

export async function conectarDB() {
  const opciones = {
    autoIndex: config.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 5000,
  };

  try {
    mongoose.set('sanitizeFilter', true);
    await mongoose.connect(config.MONGODB_URI, opciones);
    logger.info('Conexion exitosa a MongoDB Atlas');
  } catch (error) {
    logger.error({ error: error.message }, 'Fallo la conexion inicial a MongoDB Atlas');
    if (config.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  mongoose.connection.on('disconnected', () => {
    logger.warn('Conexion perdida con MongoDB Atlas');
  });

  mongoose.connection.on('reconnected', () => {
    logger.info('Reconectado a MongoDB Atlas');
  });

  mongoose.connection.on('error', (err) => {
    logger.error({ err }, 'Error en la conexion de MongoDB Atlas');
  });
}

export async function desconectarDB() {
  await mongoose.disconnect();
  logger.info('Desconectado de MongoDB Atlas');
}
