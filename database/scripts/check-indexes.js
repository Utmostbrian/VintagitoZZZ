import { connect, disconnect } from '../src/lib/connection.js';
import { loadEnvFile } from '../src/lib/env.js';
import { checkQueryPlans } from '../src/lib/queryPlans.js';

loadEnvFile();
const connection = await connect();
try {
  const { db } = connection;
  const product = await db.collection('products').findOne({}, { projection: { estilo_id: 1, coleccion_id: 1, tipo_id: 1 } });
  if (!product) throw new Error('No hay prendas: corre npm run seed antes de verificar los índices');

  const results = await checkQueryPlans(db, {
    styleId: product.estilo_id,
    collectionId: product.coleccion_id,
    typeId: product.tipo_id,
  });
  console.table(results.map(({ name, ok, stages }) => ({ consulta: name, ok, etapas: stages.join(', ') })));
  if (results.some(({ ok }) => !ok)) process.exitCode = 1;
} finally {
  await disconnect();
}
