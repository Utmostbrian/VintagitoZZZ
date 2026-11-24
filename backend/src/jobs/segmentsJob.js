import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { ORDER_STATUS, CUSTOMER_SEGMENTS } from '../constants/index.js';
import { logger } from '../config/logger.js';

export async function executeSegmentsJob() {
  try {
    const ahora = new Date();
    const noventaDiasAtras = new Date(ahora.getTime() - 90 * 24 * 60 * 60 * 1000);

    const clientes = await Customer.find();

    for (const c of clientes) {
      const pedidosPagados = await Order.find({
        cliente_id: c._id,
        estado_flujo: { $in: [ORDER_STATUS.PAGADO, ORDER_STATUS.ENTREGADO] }
      }).sort({ fecha_pago: -1 });

      let nuevoSegmento = CUSTOMER_SEGMENTS.INACTIVO;

      if (pedidosPagados.length >= 2) {
        nuevoSegmento = CUSTOMER_SEGMENTS.RECURRENTE;
      } else if (pedidosPagados.length === 1) {
        const ultimaFecha = pedidosPagados[0].fecha_pago || pedidosPagados[0].createdAt;
        if (ultimaFecha >= noventaDiasAtras) {
          nuevoSegmento = CUSTOMER_SEGMENTS.NUEVO;
        } else {
          nuevoSegmento = CUSTOMER_SEGMENTS.EN_RIESGO;
        }
      }

      if (c.segmento !== nuevoSegmento) {
        c.segmento = nuevoSegmento;
        await c.save();
      }
    }

    logger.info({ totalClientes: clientes.length }, '🎯 Segmentos de clientes RFM recalculados exitosamente');
  } catch (error) {
    logger.error({ error: error.message }, 'Error al recalcular segmentos de clientes');
  }
}
