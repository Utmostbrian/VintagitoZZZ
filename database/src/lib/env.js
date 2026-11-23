/**
 * Variables de entorno de la capa de datos (ver database/.env.example). Se leen al usarlas y no al
 * importar, porque el Core API carga su .env después de resolver los import.
 */
export function readRequired(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (ver database/.env.example)`);
  return value;
}

/**
 * Carga el archivo de entorno de los scripts: `.env` (dev) o el que indique DB_ENV_FILE, por ejemplo
 * `.env.staging`. Sin archivo, las variables llegan del entorno (CI y Render).
 */
export function loadEnvFile() {
  const file = process.env.DB_ENV_FILE;
  if (file) return process.loadEnvFile(file);
  try {
    process.loadEnvFile('.env');
  } catch {
    // Sin .env local.
  }
}

/** Solo se trabaja sobre dev y staging: producción necesita permiso explícito del responsable. */
export function assertNotProduction(dbName) {
  if (!/_(dev|staging|test)$/.test(dbName) || process.env.NODE_ENV === 'production') {
    throw new Error(`Base bloqueada: ${dbName}. Solo se permiten vintagitozzz_dev y vintagitozzz_staging`);
  }
}
