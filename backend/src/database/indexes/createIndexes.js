import { connectDB, disconnectDB } from '../../config/database.js';
import { logger } from '../../config/logger.js';
import {
  Product,
  Style,
  Collection,
  GarmentType,
  User,
  Customer,
  Order,
  Event,
  Document
} from '../../models/index.js';

export async function createAllIndexes() {
  logger.info('🔨 Creando y sincronizando índices en MongoDB Atlas...');

  await Promise.all([
    Product.syncIndexes(),
    Style.syncIndexes(),
    Collection.syncIndexes(),
    GarmentType.syncIndexes(),
    User.syncIndexes(),
    Customer.syncIndexes(),
    Order.syncIndexes(),
    Event.syncIndexes(),
    Document.syncIndexes()
  ]);

  logger.info('✅ Todos los índices de la sección 3 del TRD v1.4 creados exitosamente');
}

// Ejecución directa si se invoca desde la consola
if (process.argv[1] && process.argv[1].endsWith('createIndexes.js')) {
  (async () => {
    try {
      await connectDB();
      await createAllIndexes();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      logger.error({ error: err.message }, 'Error al crear índices');
      process.exit(1);
    }
  })();
}
