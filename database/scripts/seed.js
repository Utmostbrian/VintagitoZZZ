import { connect, disconnect } from '../src/lib/connection.js';
import { assertDatabaseAllowed, loadEnvFile, readRequired } from '../src/lib/env.js';
import { seedDatabase } from '../src/seed/seedDatabase.js';

loadEnvFile();
const dbName = readRequired('MONGODB_DB');
assertDatabaseAllowed(dbName);
await connect();
try {
  await seedDatabase();
  console.log(`Seed cargado en ${dbName}`);
} finally {
  await disconnect();
}
