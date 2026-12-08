/**
 * Variables de entorno de la capa de datos (ver database/.env.example). Se leen al usarlas y no al
 * importar, porque el Core API carga su .env después de resolver los import.
 */
export function readRequired(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (ver database/.env.example)`);
  return value;
}

const NON_PRODUCTION_DB = /_(dev|staging|test)$/;
const PRODUCTION_FLAG = 'ALLOW_PRODUCTION_DB';

/**
 * Carga el archivo de entorno de los scripts: `.env` (dev) o el que indique DB_ENV_FILE, por ejemplo
 * `.env.staging`. Sin archivo, las variables llegan del entorno (CI y Render).
 */
export function loadEnvFile() {
  const flagFromCommand = process.env[PRODUCTION_FLAG];
  loadFile(process.env.DB_ENV_FILE);
  // Guardado en un archivo, el flag abriría producción en todas las corridas siguientes.
  if (process.env[PRODUCTION_FLAG] !== flagFromCommand) {
    throw new Error(`${PRODUCTION_FLAG} no se guarda en archivos de entorno: pásala en línea solo en el comando que la necesita`);
  }
}

function loadFile(file) {
  if (file) return process.loadEnvFile(file);
  try {
    process.loadEnvFile('.env');
  } catch {
    // Sin .env local.
  }
}

/** Producción es toda base sin sufijo _dev, _staging o _test, o cualquiera con NODE_ENV=production. */
function productionReason(dbName) {
  if (process.env.NODE_ENV === 'production') return 'NODE_ENV=production';
  if (!NON_PRODUCTION_DB.test(dbName)) return 'no termina en _dev, _staging ni _test';
  return null;
}

export function isProductionDatabase(dbName) {
  return productionReason(dbName) !== null;
}

/**
 * Guardia de migrate, seed y admin:create. Producción pasa solo si ALLOW_PRODUCTION_DB es idéntico al
 * nombre de la base destino: un valor genérico ("true", "1") o de otra base no abre la puerta.
 */
export function assertDatabaseAllowed(dbName) {
  const reason = productionReason(dbName);
  if (!reason) return;
  const flag = process.env[PRODUCTION_FLAG];
  if (flag && flag === dbName) return;
  const hint = flag
    ? `${PRODUCTION_FLAG} no coincide con MONGODB_DB`
    : `para usarla define ${PRODUCTION_FLAG} con el mismo valor que MONGODB_DB, solo en este comando`;
  throw new Error(`Base bloqueada: ${dbName} se trata como producción (${reason}); ${hint}`);
}

/** Guardia de los datos sintéticos: nunca en producción, ni siquiera con ALLOW_PRODUCTION_DB. */
export function assertNotProduction(dbName) {
  const reason = productionReason(dbName);
  if (!reason) return;
  throw new Error(
    `Base bloqueada: ${dbName} se trata como producción (${reason}); los datos sintéticos nunca se cargan ni se borran en producción, ni con ${PRODUCTION_FLAG}`,
  );
}
