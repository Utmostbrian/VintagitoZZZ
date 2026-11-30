import { Product } from '@vintagitozzz/database';
import logger from '../config/logger.js';
import IndexNowService from '../services/IndexNowService.js';

export async function publicarProductosProgramados() {
  const ahora = new Date();
  const log = logger.child({ job: 'publicarProductosProgramados' });
  const vencidas = { estado_publicacion: 'programada', publicar_en: { $lte: ahora } };

  try {
    // Los ids se leen antes de publicar para avisar a IndexNow solo por estas prendas.
    const ids = await Product.distinct('_id', vencidas);
    if (!ids.length) return;

    const result = await Product.updateMany(
      { ...vencidas, _id: { $in: ids } },
      {
        $set: {
          estado_publicacion: 'publicada',
          fecha_publicacion: ahora,
        },
        $unset: { publicar_en: '' },
      },
    );

    log.info({ publicados: result.modifiedCount }, 'Productos programados publicados');
    IndexNowService.notifyProductsChanged(ids);
  } catch (error) {
    log.error({ err: error }, 'Error al publicar productos programados');
  }
}
