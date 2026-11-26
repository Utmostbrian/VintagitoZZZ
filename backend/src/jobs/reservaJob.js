import { Product, Order } from '@vintagitozzz/database';
import logger from '../config/logger.js';

export async function liberarReservasExpiradas() {
  const ahora = new Date();
  const log = logger.child({ job: 'liberarReservasExpiradas' });

  try {
    // 1. Busca órdenes pendientes cuya reserva haya expirado
    const ordenesExpiradas = await Order.find({
      estado_flujo: 'pendiente',
      reserva_expira: { $lt: ahora },
    }).select('_id items');

    const ordenIds = ordenesExpiradas.map((o) => o._id);

    // 2. Cancela las órdenes expiradas para que no queden pendientes por siempre
    if (ordenIds.length > 0) {
      const resultOrdenes = await Order.updateMany(
        {
          _id: { $in: ordenIds },
          estado_flujo: 'pendiente',
        },
        {
          $set: { estado_flujo: 'cancelado' },
          $push: {
            historial_estados: {
              estado: 'cancelado',
              fecha: ahora,
              actor: 'sistema_expiracion',
            },
          },
        },
      );

      log.info(
        { canceladas: resultOrdenes.modifiedCount },
        'Órdenes pendientes canceladas por expiración',
      );
    }

    // 3. Libera los productos que sigan en reserva expirada o reservados por órdenes expiradas
    const resultProductos = await Product.updateMany(
      {
        estado_stock: 'reservada',
        $or: [
          { reservado_hasta: { $lt: ahora } },
          { reservado_orden: { $in: ordenIds } },
        ],
      },
      {
        $set: {
          estado_stock: 'disponible',
          reservado_hasta: null,
          reservado_orden: null,
        },
      },
    );

    if (resultProductos.modifiedCount > 0) {
      log.info(
        { liberados: resultProductos.modifiedCount },
        'Productos liberados de reserva expirada',
      );
    }
  } catch (error) {
    log.error({ err: error }, 'Error al liberar reservas expiradas');
  }
}
