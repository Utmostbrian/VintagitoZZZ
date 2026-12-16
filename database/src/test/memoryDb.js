import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import * as createCollections from '../../migrations/20261123120000-crear-colecciones-e-indices.js';
import * as loadTaxonomies from '../../migrations/20261123120100-cargar-estilos-colecciones-y-tipos.js';
import * as expensesIndex from '../../migrations/20261123190000-indice-gastos-de-documentos.js';
import * as collectionBanners from '../../migrations/20261124120000-portadas-de-colecciones.js';
import * as schemaValidators from '../../migrations/20261130120000-validadores-de-esquema.js';
import * as merchantPolicies from '../../migrations/20261201120000-politicas-comerciales.js';
import * as socialCaptures from '../../migrations/20261202120000-capturas-de-perfiles-sociales.js';
import * as y2kCollection from '../../migrations/20261203120000-coleccion-y2k-en-portada.js';
import * as productCost from '../../migrations/20261204120000-costo-de-compra-en-productos.js';
import * as y2kProducts from '../../migrations/20261208120000-prendas-en-coleccion-y2k.js';
import * as removeY2k from '../../migrations/20261212120000-quitar-y2k-del-sitio-publico.js';
import * as latestPosts from '../../migrations/20261212130000-capturas-de-ultima-publicacion.js';
import * as curatedCollections from '../../migrations/20261215120000-ocho-prendas-por-coleccion.js';
import * as removeShorts from '../../migrations/20261215130000-quitar-filtro-shorts.js';
import * as manualOrders from '../../migrations/20261216120000-origen-manual-en-pedidos.js';
import { connect, disconnect } from '../lib/connection.js';

export const migrations = [createCollections, loadTaxonomies, expensesIndex, collectionBanners, schemaValidators, merchantPolicies, socialCaptures, y2kCollection, productCost, y2kProducts, removeY2k, latestPosts, curatedCollections, removeShorts, manualOrders];

/** Replica set en memoria como Atlas M0, para probar transacciones. `migrate` aplica las migraciones. */
export async function startMemoryDb({ migrate = true } = {}) {
  const server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connect({ uri: server.getUri(), dbName: 'vintagitozzz_test' });
  const { db } = mongoose.connection;
  if (migrate) {
    for (const migration of migrations) await migration.up(db);
  }
  return {
    db,
    stop: async () => {
      await disconnect();
      await server.stop();
    },
  };
}
