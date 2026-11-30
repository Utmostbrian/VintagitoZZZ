import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { connect, disconnect } from '../src/lib/connection.js';
import { assertNotProduction, loadEnvFile, readRequired } from '../src/lib/env.js';
import { removeSyntheticData, seedSyntheticDataset } from '../src/seed/syntheticDataset.js';

// generar.py escribe en el directorio actual. La copia de DATASETS_DIR no trae products ni users, así
// que se regenera siempre en un temporal (semilla fija: mismo resultado en cada corrida).
const DATASET_FOLDER = '01_sintetico_vintagitozzz';
const GENERATOR = 'generar.py';
const GENERATED_FOLDER = 'dataset_sintetico_vintagitozzz';
const CLEAN_FLAG = '--limpiar';

const run = promisify(execFile);

async function generateDataset(workDir) {
  const generator = path.join(readRequired('DATASETS_DIR'), DATASET_FOLDER, GENERATOR);
  await run('python3', ['-I', generator], { cwd: workDir });
  return path.join(workDir, GENERATED_FOLDER);
}

async function seed() {
  const workDir = await mkdtemp(path.join(tmpdir(), 'vintagitozzz-sintetico-'));
  try {
    const datasetDir = await generateDataset(workDir);
    await connect();
    await seedSyntheticDataset(datasetDir);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

loadEnvFile();
const dbName = readRequired('MONGODB_DB');
assertNotProduction(dbName);
const clean = process.argv.includes(CLEAN_FLAG);
try {
  if (clean) {
    await connect();
    await removeSyntheticData();
  } else {
    await seed();
  }
  console.log(clean ? `Datos sintéticos borrados de ${dbName}` : `Dataset sintético cargado en ${dbName}`);
} finally {
  await disconnect();
}
