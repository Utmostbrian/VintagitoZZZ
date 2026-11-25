import mongoose from 'mongoose';
import { Product, Customer, Order, Counter } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import config from '../config/env.js';
import { MINUTE_MS } from '../utils/time.js';

class ReservaService {
  async siguienteCodigo(session) {
    const anio = new Date().getFullYear();
    const idContador = `orden-${anio}`;

    const contador = await Counter.findOneAndUpdate(
      { _id: idContador },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, session },
    );

    const padSeq = String(contador.seq).padStart(3, '0');
    return `ORD-${anio}-${padSeq}`;
  }

  // Regla de negocio: todo o nada; si falla una sola prenda, se revierte y devuelve 409.
  async reservar(datos, idempotencyKey) {
    const { ids, nombre, telefono, utm, ga_client_id } = datos;

    const ahora = new Date();
    const reservaMinutos = config.RESERVA_MINUTOS;
    const expiraHasta = new Date(ahora.getTime() + reservaMinutos * MINUTE_MS);

    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const cliente = await Customer.findOneAndUpdate(
        { telefono },
        {
          $set: {
            nombre,
            consentimiento: { aceptado: true, fecha: ahora, version_aviso: config.PRIVACY_NOTICE_VERSION },
          },
          $setOnInsert: { origen_utm: utm || {}, segmento: 'nuevo' },
        },
        { upsert: true, session, new: true },
      );

      const itemsReservados = [];
      const ordenId = new mongoose.Types.ObjectId();

      // Actualizacion condicional atomica: cada prenda es una unidad unica
      for (const id of ids) {
        if (!mongoose.isValidObjectId(id)) {
          throw AppError.badRequest(`ID de prenda invalido: ${id}`);
        }

        const prenda = await Product.findOneAndUpdate(
          {
            _id: id,
            estado_publicacion: 'publicada',
            $or: [
              { estado_stock: 'disponible' },
              { estado_stock: 'reservada', reservado_hasta: { $lt: ahora } },
            ],
          },
          {
            $set: {
              estado_stock: 'reservada',
              reservado_hasta: expiraHasta,
              reservado_orden: ordenId,
            },
          },
          { session, new: true },
        ).select('+costo');

        if (!prenda) {
          throw new AppError(
            409,
            'PRENDA_NO_DISPONIBLE',
            'Una o mas prendas de tu carrito ya no se encuentran disponibles',
            { ids_en_conflicto: [id] },
          );
        }

        itemsReservados.push({
          product_id: prenda._id,
          titulo: prenda.titulo,
          sku: prenda.sku,
          talla: prenda.talla_etiqueta ?? null,
          precio_unitario: prenda.precio,
          costo_unitario: prenda.costo || 0,
        });
      }

      // El total se calcula en el servidor
      const totalServidor = itemsReservados.reduce(
        (acum, item) => acum + item.precio_unitario,
        0,
      );

      const codigoOrden = await this.siguienteCodigo(session);

      const nuevaOrden = new Order({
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
            actor: 'cliente',
          },
        ],
        reserva_expira: expiraHasta,
        origen: 'web',
        origen_utm: utm || {},
        ga_client_id: ga_client_id || null,
        idempotency_key: idempotencyKey,
      });

      await nuevaOrden.save({ session });

      await session.commitTransaction();

      return { orden: nuevaOrden, cliente };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // Tambien cancela los pedidos pendientes asociados.
  async liberarVencidas() {
    const ahora = new Date();

    const prendasVencidas = await Product.find({
      estado_stock: 'reservada',
      reservado_hasta: { $lt: ahora },
    }).lean();

    if (prendasVencidas.length === 0) return { liberadas: 0, ordenesCanceladas: 0 };

    const idsPrendas = prendasVencidas.map((p) => p._id);
    const ordenesIds = [
      ...new Set(prendasVencidas.map((p) => p.reservado_orden).filter(Boolean)),
    ];

    await Product.updateMany(
      { _id: { $in: idsPrendas } },
      {
        $set: {
          estado_stock: 'disponible',
          reservado_hasta: null,
          reservado_orden: null,
        },
      },
    );

    if (ordenesIds.length > 0) {
      await Order.updateMany(
        { _id: { $in: ordenesIds }, estado_flujo: 'pendiente' },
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
    }

    return {
      liberadas: idsPrendas.length,
      ordenesCanceladas: ordenesIds.length,
    };
  }

  async extender(codigoOrden, minutos) {
    const orden = await Order.findOne({ codigo_orden: codigoOrden });
    if (!orden) throw AppError.notFound('Pedido no encontrado');

    if (orden.estado_flujo !== 'pendiente') {
      throw AppError.conflict('Solo se puede extender la reserva de pedidos pendientes');
    }

    const nuevaExpiracion = new Date(Date.now() + minutos * MINUTE_MS);
    // historial_estados registra solo cambios de estado (ORDER_STATES); extender no cambia el estado.
    orden.reserva_expira = nuevaExpiracion;
    await orden.save();

    const productIds = orden.items.map((i) => i.product_id);
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: { reservado_hasta: nuevaExpiracion } },
    );

    return orden;
  }
}

export default new ReservaService();
