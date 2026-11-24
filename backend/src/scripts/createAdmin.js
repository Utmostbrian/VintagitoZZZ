import argon2 from 'argon2';
import { User } from '../models/index.js';
import { conectarDB, desconectarDB } from '../config/database.js';
import logger from '../config/logger.js';

async function crearAdmin() {
  const args = process.argv.slice(2);
  const email = args[0] || 'admin@vintagitozzz.dev';
  const clave = args[1] || 'Admin2026!';
  const nombre = args[2] || 'Administrador';

  await conectarDB();

  try {
    const usuarioExistente = await User.findOne({ email });
    if (usuarioExistente) {
      logger.warn(`El usuario con email ${email} ya existe. Actualizando contraseña y rol...`);
      usuarioExistente.password_hash = await argon2.hash(clave);
      usuarioExistente.rol = 'admin';
      usuarioExistente.activo = true;
      await usuarioExistente.save();
      logger.info(`Administrador ${email} actualizado con exito.`);
    } else {
      const password_hash = await argon2.hash(clave);
      await User.create({
        nombre,
        email,
        password_hash,
        rol: 'admin',
        activo: true,
      });
      logger.info(`Administrador ${email} creado con exito.`);
    }
  } catch (error) {
    logger.error({ err: error }, 'Error al crear usuario administrador');
  } finally {
    await desconectarDB();
    process.exit(0);
  }
}

crearAdmin();
