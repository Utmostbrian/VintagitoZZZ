// Job para publicar productos programados
import { Producto } from '../models/index.js';
import logger from '../config/logger.js';

export async function publicarProductosProgramados() {
  const ahora = new Date();
  const log = logger.child({ job: 'publicarProductosProgramados' });

  try {
    const result = await Producto.updateMany(
      {
        estado_publicacion: 'programada',
        publicar_en: { $lte: ahora }
      },
      {
        $set: {
          estado_publicacion: 'publicada',
          fecha_publicacion: ahora
        },
        $unset: { publicar_en: '' }
      }
    );

    if (result.modifiedCount > 0) {
      log.info(
        { publicados: result.modifiedCount },
        'Productos programados publicados'
      );
    }
  } catch (error) {
    log.error({ err: error }, 'Error al publicar productos programados');
  }
}
