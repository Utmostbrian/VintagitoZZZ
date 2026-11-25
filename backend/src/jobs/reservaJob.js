import { Product, Order } from '@vintagitozzz/database';
import logger from '../config/logger.js';

export async function liberarReservasExpiradas() {
  const ahora = new Date();
  const log = logger.child({ job: 'liberarReservasExpiradas' });

  try {
    const productosExpirados = await Product.find({
      estado_stock: 'reservada',
      reservado_hasta: { $lt: ahora },
    });

    if (productosExpirados.length === 0) {
      return;
    }

    const ordenIds = productosExpirados
      .map((p) => p.reservado_orden)
      .filter(Boolean);

    const resultProductos = await Product.updateMany(
      {
        estado_stock: 'reservada',
        reservado_hasta: { $lt: ahora },
      },
      {
        $set: {
          estado_stock: 'disponible',
          reservado_hasta: null,
          reservado_orden: null,
        },
      },
    );

    log.info(
      { liberados: resultProductos.modifiedCount },
      'Productos liberados de reserva expirada',
    );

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
        'Ordenes pendientes canceladas por expiracion',
      );
    }
  } catch (error) {
    log.error({ err: error }, 'Error al liberar reservas expiradas');
  }
}
