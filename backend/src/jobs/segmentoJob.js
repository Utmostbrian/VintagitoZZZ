import { Customer, Order } from '@vintagitozzz/database';
import logger from '../config/logger.js';
import { DAY_MS } from '../utils/time.js';

export async function recalcularSegmentos() {
  const log = logger.child({ job: 'recalcularSegmentos' });
  const ahora = new Date();
  const hace60Dias = new Date(ahora.getTime() - 60 * DAY_MS);
  const hace120Dias = new Date(ahora.getTime() - 120 * DAY_MS);

  try {
    const clientes = await Customer.find({});
    const estadosValidos = ['pagado', 'entregado'];

    const operaciones = [];

    for (const cliente of clientes) {
      const ordenes = await Order.find({
        cliente_id: cliente._id,
        estado_flujo: { $in: estadosValidos },
      })
        .sort({ createdAt: -1 })
        .select('createdAt')
        .lean();

      let segmento;
      const totalOrdenes = ordenes.length;
      const ultimaOrden = ordenes[0]?.createdAt;

      if (totalOrdenes === 0) {
        segmento = 'nuevo';
      } else if (ultimaOrden < hace120Dias) {
        segmento = 'inactivo';
      } else if (ultimaOrden < hace60Dias && totalOrdenes > 1) {
        segmento = 'en_riesgo';
      } else if (totalOrdenes >= 2) {
        segmento = 'recurrente';
      } else {
        segmento = 'nuevo';
      }

      if (cliente.segmento !== segmento) {
        operaciones.push({
          updateOne: {
            filter: { _id: cliente._id },
            update: { $set: { segmento } },
          },
        });
      }
    }

    if (operaciones.length > 0) {
      await Customer.bulkWrite(operaciones);
      log.info({ actualizados: operaciones.length }, 'Segmentos de clientes actualizados');
    }
  } catch (error) {
    log.error({ err: error }, 'Error al recalcular segmentos');
  }
}
