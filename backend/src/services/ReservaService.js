import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { STOCK_STATUS, ORDER_STATUS } from '../constants/index.js';
import { ConflictError, NotFoundError } from '../errors/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export class ReservaService {
  /**
   * Reserva atómica de un conjunto de prendas dentro de una transacción (D-02, RF-10, RF-11)
   */
  static async reservar(ids, ordenId, session) {
    const ahora = new Date();
    const hasta = new Date(ahora.getTime() + env.RESERVA_MINUTOS * 60 * 1000);
    const itemsReservados = [];

    for (const id of ids) {
      const prenda = await Product.findOneAndUpdate(
        {
          _id: id,
          estado_publicacion: 'publicada',
          $or: [
            { estado_stock: STOCK_STATUS.DISPONIBLE },
            { estado_stock: STOCK_STATUS.RESERVADA, reservado_hasta: { $lt: ahora } }
          ]
        },
        {
          $set: {
            estado_stock: STOCK_STATUS.RESERVADA,
            reservado_hasta: hasta,
            reservado_orden: ordenId
          }
        },
        { session, new: true }
      );

      if (!prenda) {
        // CP-03 / RF-11: Se lanza conflicto con el ID específico que falló
        throw new ConflictError(
          `La prenda "${id}" ya no se encuentra disponible`,
          { no_disponibles: [id] }
        );
      }

      itemsReservados.push({
        product_id: prenda._id,
        titulo: prenda.titulo,
        sku: prenda.sku,
        talla: prenda.talla_etiqueta,
        precio_unitario: prenda.precio,
        costo_unitario: prenda.costo || 0
      });
    }

    return {
      hasta,
      items: itemsReservados
    };
  }

  /**
   * Libera prendas con reserva vencida y cancela pedidos pendientes asociados (TRD 4.2)
   * Invocado por el job de cada minuto.
   */
  static async liberarVencidas() {
    const ahora = new Date();

    // 1. Encontrar pedidos pendientes cuya reserva haya expirado
    const pedidosVencidos = await Order.find({
      estado_flujo: ORDER_STATUS.PENDIENTE,
      reserva_expira: { $lt: ahora }
    });

    for (const pedido of pedidosVencidos) {
      pedido.estado_flujo = ORDER_STATUS.CANCELADO;
      pedido.historial_estados.push({
        estado: ORDER_STATUS.CANCELADO,
        fecha: ahora,
        actor: 'sistema_job_reserva'
      });
      await pedido.save();
    }

    // 2. Liberar prendas reservadas vencidas
    const resultado = await Product.updateMany(
      {
        estado_stock: STOCK_STATUS.RESERVADA,
        reservado_hasta: { $lt: ahora }
      },
      {
        $set: {
          estado_stock: STOCK_STATUS.DISPONIBLE,
          reservado_hasta: null,
          reservado_orden: null
        }
      }
    );

    if (resultado.modifiedCount > 0) {
      logger.info({ prendasLiberadas: resultado.modifiedCount }, '🔄 Prendas con reserva expirada devueltas a disponibles');
    }

    return resultado.modifiedCount;
  }

  /**
   * Extiende manualmente la reserva desde el panel de administración (RF-18)
   */
  static async extender(codigoOrden, minutos = 30) {
    const pedido = await Order.findOne({ codigo_orden: codigoOrden });
    if (!pedido) {
      throw new NotFoundError(`Pedido ${codigoOrden} no encontrado`);
    }

    if (pedido.estado_flujo !== ORDER_STATUS.PENDIENTE) {
      throw new ConflictError('Solo se puede extender la reserva de pedidos en estado pendiente');
    }

    const baseTiempo = pedido.reserva_expira && pedido.reserva_expira > new Date()
      ? pedido.reserva_expira.getTime()
      : Date.now();

    const nuevaExpira = new Date(baseTiempo + minutos * 60 * 1000);
    pedido.reserva_expira = nuevaExpira;
    pedido.historial_estados.push({
      estado: pedido.estado_flujo,
      fecha: new Date(),
      actor: `admin_extension_${minutos}m`
    });
    await pedido.save();

    const productIds = pedido.items.map(item => item.product_id);
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: { reservado_hasta: nuevaExpira } }
    );

    return {
      codigo_orden: pedido.codigo_orden,
      nueva_expiracion: nuevaExpira
    };
  }
}
