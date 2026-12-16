import mongoose from 'mongoose';
import { Product, Customer, Order, Counter } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import config from '../config/env.js';
import { availableStockFilter } from '../utils/stockState.js';
import { MINUTE_MS } from '../utils/time.js';

/** Línea de pedido con el precio y el costo de la prenda al momento de venderla (la prenda trae `+costo`). */
export const orderItemFrom = (prenda) => ({
  product_id: prenda._id,
  titulo: prenda.titulo,
  sku: prenda.sku,
  talla: prenda.talla_etiqueta ?? null,
  precio_unitario: prenda.precio,
  costo_unitario: prenda.costo ?? null,
});

class ReservaService {
  async siguienteCodigo(session) {
    const anio = new Date().getFullYear();
    const idContador = `orden-${anio}`;

    const contador = await Counter.findOneAndUpdate(
      { _id: idContador },
      { $inc: { seq: 1 } },
      { returnDocument: 'after', upsert: true, session },
    );

    const padSeq = String(contador.seq).padStart(3, '0');
    return `ORD-${anio}-${padSeq}`;
  }

  // Regla de negocio: todo o nada; si falla una sola prenda, se revierte y devuelve 409 con details.ids.
  // withTransaction reintenta el WriteConflict de compras simultáneas; en el reintento la prenda ya no está libre y
  // la respuesta es el 409 de arriba en vez de un 500.
  async reservar(datos, idempotencyKey) {
    const session = await mongoose.startSession();
    try {
      return await session.withTransaction(() => this.reservarEnSesion(datos, idempotencyKey, session));
    } finally {
      await session.endSession();
    }
  }

  async reservarEnSesion(datos, idempotencyKey, session) {
    const { ids, nombre, telefono, utm, ga_client_id } = datos;

    const ahora = new Date();
    const expiraHasta = new Date(ahora.getTime() + config.RESERVA_MINUTOS * MINUTE_MS);

    const cliente = await Customer.findOneAndUpdate(
      { telefono },
      {
        $set: {
          nombre,
          consentimiento: { aceptado: true, fecha: ahora, version_aviso: config.PRIVACY_NOTICE_VERSION },
        },
        // telefono va también aquí para que runValidators le aplique el patrón del modelo al insertar.
        $setOnInsert: { telefono, origen_utm: utm || {}, segmento: 'nuevo' },
      },
      { upsert: true, session, returnDocument: 'after', runValidators: true },
    );

    const itemsReservados = [];
    const ordenId = new mongoose.Types.ObjectId();

    // Actualización condicional atómica: cada prenda es una unidad única
    for (const id of ids) {
      if (!mongoose.isValidObjectId(id)) {
        throw AppError.badRequest(`ID de prenda inválido: ${id}`);
      }

      const prenda = await Product.findOneAndUpdate(
        {
          _id: id,
          estado_publicacion: 'publicada',
          ...availableStockFilter(ahora),
        },
        {
          $set: {
            estado_stock: 'reservada',
            reservado_hasta: expiraHasta,
            reservado_orden: ordenId,
          },
        },
        { session, returnDocument: 'after' },
      ).select('+costo');

      if (!prenda) {
        throw new AppError(
          409,
          'NO_DISPONIBLE',
          'Algunas prendas ya no están disponibles',
          { ids: [id] },
        );
      }

      itemsReservados.push(orderItemFrom(prenda));
    }

    // El total se calcula en el servidor
    const totalServidor = itemsReservados.reduce(
      (acum, item) => acum + item.precio_unitario,
      0,
    );

    const codigoOrden = await this.siguienteCodigo(session);

    const orden = new Order({
      _id: ordenId,
      codigo_orden: codigoOrden,
      cliente_id: cliente._id,
      items: itemsReservados,
      total: totalServidor,
      estado_flujo: 'pendiente',
      historial_estados: [
        {
          estado: 'pendiente',
          fecha: ahora,
          actor: 'web',
        },
      ],
      reserva_expira: expiraHasta,
      origen: 'web',
      origen_utm: utm || {},
      ga_client_id: ga_client_id || null,
      idempotency_key: idempotencyKey,
    });

    await orden.save({ session });

    return { orden, cliente };
  }

  async extender(codigo, minutosExtension) {
    if (!minutosExtension || minutosExtension <= 0) {
      throw AppError.badRequest('Minutos de extension invalidos');
    }

    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      const orden = await Order.findOne({ codigo_orden: codigo }).session(session);
      if (!orden) {
        throw AppError.notFound(`Pedido ${codigo} no encontrado`);
      }

      if (orden.estado_flujo !== 'pendiente') {
        throw AppError.conflict('Solo se pueden extender reservas de pedidos pendientes');
      }

      const ahora = new Date();
      const baseFecha = (orden.reserva_expira && orden.reserva_expira > ahora)
        ? orden.reserva_expira
        : ahora;

      const nuevaExpiracion = new Date(baseFecha.getTime() + minutosExtension * MINUTE_MS);
      orden.reserva_expira = nuevaExpiracion;

      const productIds = (orden.items || []).map((i) => i.product_id).filter(Boolean);
      await Product.updateMany(
        { _id: { $in: productIds }, reservado_orden: orden._id },
        { $set: { reservado_hasta: nuevaExpiracion } },
        { session },
      );

      await orden.save({ session });
      await session.commitTransaction();
      return orden;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

export default new ReservaService();
