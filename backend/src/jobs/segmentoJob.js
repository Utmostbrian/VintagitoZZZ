import {
  Customer,
  CUSTOMER_AT_RISK_AFTER_DAYS,
  CUSTOMER_INACTIVE_AFTER_DAYS,
  Order,
  RECURRING_CUSTOMER_MIN_ORDERS,
  SOLD_ORDER_STATES,
} from '@vintagitozzz/database';
import logger from '../config/logger.js';
import { DAY_MS } from '../utils/time.js';

export async function recalcularSegmentos() {
  const log = logger.child({ job: 'recalcularSegmentos' });
  const ahora = new Date();
  const atRiskBefore = new Date(ahora.getTime() - CUSTOMER_AT_RISK_AFTER_DAYS * DAY_MS);
  const inactiveBefore = new Date(ahora.getTime() - CUSTOMER_INACTIVE_AFTER_DAYS * DAY_MS);

  try {
    const clientes = await Customer.find({});
    const operaciones = [];

    for (const cliente of clientes) {
      const ordenes = await Order.find({
        cliente_id: cliente._id,
        estado_flujo: { $in: SOLD_ORDER_STATES },
      })
        .sort({ createdAt: -1 })
        .select('createdAt')
        .lean();

      let segmento;
      const totalOrdenes = ordenes.length;
      const ultimaOrden = ordenes[0]?.createdAt;

      if (totalOrdenes === 0) {
        segmento = 'nuevo';
      } else if (ultimaOrden < inactiveBefore) {
        segmento = 'inactivo';
      } else if (ultimaOrden < atRiskBefore && totalOrdenes >= RECURRING_CUSTOMER_MIN_ORDERS) {
        segmento = 'en_riesgo';
      } else if (totalOrdenes >= RECURRING_CUSTOMER_MIN_ORDERS) {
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
