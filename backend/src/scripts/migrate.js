import {
  User,
  Style,
  Collection,
  GarmentType,
  Product,
  Customer,
  Order,
  Document,
  Event,
  SocialPost,
  SocialLink,
  SiteContent,
  Forecast,
  Counter,
} from '../models/index.js';
import { conectarDB, desconectarDB } from '../config/database.js';
import logger from '../config/logger.js';

async function migrarIndices() {
  await conectarDB();
  logger.info('Iniciando sincronizacion y creacion de indices en MongoDB Atlas...');

  const modelos = [
    { nombre: 'User', modelo: User },
    { nombre: 'Style', modelo: Style },
    { nombre: 'Collection', modelo: Collection },
    { nombre: 'GarmentType', modelo: GarmentType },
    { nombre: 'Product', modelo: Product },
    { nombre: 'Customer', modelo: Customer },
    { nombre: 'Order', modelo: Order },
    { nombre: 'Document', modelo: Document },
    { nombre: 'Event', modelo: Event },
    { nombre: 'SocialPost', modelo: SocialPost },
    { nombre: 'SocialLink', modelo: SocialLink },
    { nombre: 'SiteContent', modelo: SiteContent },
    { nombre: 'Forecast', modelo: Forecast },
    { nombre: 'Counter', modelo: Counter },
  ];

  try {
    for (const { nombre, modelo } of modelos) {
      await modelo.syncIndexes();
      logger.info(`Indices sincronizados exitosamente para la coleccion ${nombre}`);
    }
    logger.info('Todos los indices fueron sincronizados de acuerdo a la especificacion ESR del TRD.');
  } catch (error) {
    logger.error({ err: error }, 'Error durante la sincronizacion de indices');
  } finally {
    await desconectarDB();
    process.exit(0);
  }
}

migrarIndices();
