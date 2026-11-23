import { connect, disconnect } from '../src/lib/connection.js';
import { assertNotProduction, readRequired } from '../src/lib/env.js';
import { seedDatabase } from '../src/seed/seedDatabase.js';

const dbName = readRequired('MONGODB_DB');
assertNotProduction(dbName);
await connect();
try {
  await seedDatabase();
  console.log(`Seed cargado en ${dbName}`);
} finally {
  await disconnect();
}
