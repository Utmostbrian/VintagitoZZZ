import { connect, disconnect } from '../src/lib/connection.js';
import { assertDatabaseAllowed, isProductionDatabase, loadEnvFile, readRequired } from '../src/lib/env.js';
import { seedCatalog, seedDatabase } from '../src/seed/seedDatabase.js';

loadEnvFile();
const dbName = readRequired('MONGODB_DB');
assertDatabaseAllowed(dbName);
await connect();
try {
  const production = isProductionDatabase(dbName);
  await (production ? seedCatalog() : seedDatabase());
  console.log(`Seed ${production ? 'de catálogo y sitio' : 'completo'} cargado en ${dbName}`);
} finally {
  await disconnect();
}
