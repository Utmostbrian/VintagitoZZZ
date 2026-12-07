import { assertDatabaseAllowed, loadEnvFile, readRequired } from './src/lib/env.js';

loadEnvFile();

const databaseName = readRequired('MONGODB_DB');
assertDatabaseAllowed(databaseName);

/** Configuración de migrate-mongo (TRD v1.4 §8). Solo MONGODB_URI y MONGODB_DB cambian por entorno. */
export default {
  mongodb: {
    url: readRequired('MONGODB_URI'),
    databaseName,
  },
  migrationsDir: 'migrations',
  changelogCollectionName: 'changelog',
  lockCollectionName: 'changelog_lock',
  lockTtl: 300,
  migrationFileExtension: '.js',
  useFileHash: false,
  moduleSystem: 'esm',
};
