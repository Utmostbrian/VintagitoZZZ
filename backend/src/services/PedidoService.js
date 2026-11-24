import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import { ReservaService } from './ReservaService.js';
import { WhatsAppService } from './WhatsAppService.js';
import { EventoService } from './EventoService.js';
import { getNextOrderCode } from '../utils/counter.js';
import {
  ORDER_STATUS,
  STOCK_STATUS,
  VALID_ORDER_TRANSITIONS
} from '../constants/index.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors/index.js';
import { logger } from '../config/logger.js';

export class PedidoService {
  /**
   * Crea un pedido con reserva transaccional de prendas e Idempotencia (D-01, D-02, CP-01, CP-05)
   */
  static async crear(datos, idempotencyKey = null) {
    // 1. Verificar idempotencia (CP-05)
    if (idempotencyKey) {
      const pedidoExistente = await Order.findOne({ idempotency_key: idempotencyKey })
        .populate('cliente_id', 'nombre telefono')
        .lean();

      if (pedidoExistente) {
        logger.info({ codigoOrden: pedidoExistente.codigo_orden, idempotencyKey }, 'Retornando pedido existente por Idempotency-Key');
        const enlaceWa = await WhatsAppService.construirEnlace(pedidoExistente);
        return {
          pedido: pedidoExistente,
          whatsapp: enlaceWa,
          ya_existia: true
        };
      }
    }

    const { ids, nombre, telefono, consentimiento, utm, ga_client_id } = datos;

    // Normalizar teléfono
    const telLimpio = telefono.replace(/\s+/g, '');

    // Iniciar sesión para transacción atómica en MongoDB Atlas M0
    const session = await mongoose.startSession();
    let pedidoFinal = null;
    let enlaceWhatsappFinal = null;

    try {
      await session.withTransaction(async () => {
        // A. Upsert o actualización del cliente (RF-09, RNF-07)
        const cliente = await Customer.findOneAndUpdate(
          { telefono: telLimpio },
          {
            $set: {
              nombre: nombre.trim(),
              'consentimiento.aceptado': consentimiento.aceptado,
              'consentimiento.fecha': new Date(),
              'consentimiento.version_aviso': consentimiento.version_aviso || 'v1.0'
            },
            $setOnInsert: {
              origen_utm: utm || {}
            }
          },
          { upsert: true, session, new: true, setDefaultsOnInsert: true }
        );

        const ordenId = new mongoose.Types.ObjectId();

        // B. Reservar las prendas atómicamente con actualización condicional (D-02, CP-03)
        const { hasta, items } = await ReservaService.reservar(ids, ordenId, session);

        // C. Calcular total estrictamente desde la base de datos (nunca del cliente)
        const total = items.reduce((acc, item) => acc + item.precio_unitario, 0);

        // D. Generar código atómico correlativo (ej. ORD-2026-0001)
        const codigoOrden = await getNextOrderCode(session);

        // E. Construir mensaje de WhatsApp
        const waPayload = {
          codigoOrden,
          nombreCliente: cliente.nombre,
          items,
          total
        };
        const { enlace, mensaje } = await WhatsAppService.construirEnlace({
          codigo_orden: codigoOrden,
          cliente_id: cliente._id,
          items,
          total
        });
        enlaceWhatsappFinal = { enlace, mensaje };

        // F. Insertar pedido en estado pendiente
        const nuevoPedido = new Order({
          _id: ordenId,
          codigo_orden: codigoOrden,
          cliente_id: cliente._id,
          items,
          total,
          estado_flujo: ORDER_STATUS.PENDIENTE,
          historial_estados: [
            {
              estado: ORDER_STATUS.PENDIENTE,
              fecha: new Date(),
              actor: 'comprador'
            }
          ],
          reserva_expira: hasta,
          origen: 'web',
          origen_utm: utm || {},
          ga_client_id: ga_client_id || null,
          idempotency_key: idempotencyKey || null,
          mensaje_whatsapp: mensaje
        });

        await nuevoPedido.save({ session });
        pedidoFinal = nuevoPedido;
      });

      logger.info({ codigoOrden: pedidoFinal.codigo_orden }, '✅ Pedido creado exitosamente y prendas reservadas');

      return {
        pedido: pedidoFinal,
        whatsapp: enlaceWhatsappFinal,
        ya_existia: false
      };
    } catch (error) {
      logger.warn({ error: error.message, detalles: error.detalles }, 'Transacción de pedido revertida');
      throw error;
    } finally {
      await session.endSession();
    }
  }

  /**
   * Cambia el estado de un pedido validando la máquina de estados estricta (RF-18)
   */
  static async cambiarEstado(codigoOrden, nuevoEstado, actor = 'admin') {
    const pedido = await Order.findOne({ codigo_orden: codigoOrden });
    if (!pedido) {
      throw new NotFoundError(`Pedido con código ${codigoOrden} no encontrado`);
    }

    const estadoActual = pedido.estado_flujo;

    // Si es el mismo estado, no hay cambio
    if (estadoActual === nuevoEstado) {
      return pedido;
    }

    // Validar transición según matriz de transiciones válidas
    const transicionesValidas = VALID_ORDER_TRANSITIONS[estadoActual] || [];
    if (!transicionesValidas.includes(nuevoEstado)) {
      throw new ConflictError(
        `Transición inválida de estado: de "${estadoActual}" a "${nuevoEstado}" no está permitida`,
        { estado_actual: estadoActual, nuevo_estado: nuevoEstado, permitidos: transicionesValidas }
      );
    }

    const ahora = new Date();
    pedido.estado_flujo = nuevoEstado;
    pedido.historial_estados.push({
      estado: nuevoEstado,
      fecha: ahora,
      actor
    });

    const productIds = pedido.items.map(it => it.product_id);

    // Acciones según el nuevo estado:
    if (nuevoEstado === ORDER_STATUS.CONFIRMADO) {
      // La reserva deja de vencer (reservado_hasta queda en null)
      pedido.reserva_expira = null;
      await Product.updateMany(
        { _id: { $in: productIds } },
        { $set: { reservado_hasta: null } }
      );
    } else if (nuevoEstado === ORDER_STATUS.PAGADO) {
      // Las prendas pasan a vendidas con fecha de venta
      pedido.fecha_pago = ahora;
      await Product.updateMany(
        { _id: { $in: productIds } },
        {
          $set: {
            estado_stock: STOCK_STATUS.VENDIDA,
            fecha_venta: ahora,
            reservado_hasta: null
          }
        }
      );

      // Enviar evento de compra a GA4 vía Measurement Protocol en segundo plano (TRD 4.5)
      EventoService.enviarCompra(pedido).catch(err => {
        logger.warn({ error: err.message }, 'No se pudo reportar purchase a GA4');
      });
    } else if (nuevoEstado === ORDER_STATUS.CANCELADO) {
      // Al cancelar, las prendas vuelven a estar disponibles
      await Product.updateMany(
        { _id: { $in: productIds } },
        {
          $set: {
            estado_stock: STOCK_STATUS.DISPONIBLE,
            reservado_hasta: null,
            reservado_orden: null
          }
        }
      );
    }

    await pedido.save();
    logger.info({ codigoOrden, estadoActual, nuevoEstado }, 'Estado de pedido actualizado');
    return pedido;
  }

  /**
   * Listado de pedidos para la bandeja administrativa de Finanzas
   */
  static async listar(filtros = {}) {
    const { estado, desde, hasta, limite = 50, pagina = 1 } = filtros;
    const query = {};

    if (estado) {
      query.estado_flujo = estado;
    }

    if (desde || hasta) {
      query.createdAt = {};
      if (desde) query.createdAt.$gte = new Date(desde);
      if (hasta) query.createdAt.$lte = new Date(hasta);
    }

    const page = Math.max(Number(pagina) || 1, 1);
    const limit = Math.min(Number(limite) || 50, 100);
    const skip = (page - 1) * limit;

    const [total, pedidos] = await Promise.all([
      Order.countDocuments(query),
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('cliente_id', 'nombre telefono segmento')
        .lean()
    ]);

    return {
      pedidos,
      meta: {
        total,
        pagina: page,
        total_paginas: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Obtiene el detalle de un pedido por su código
   */
  static async obtener(codigoOrden) {
    const pedido = await Order.findOne({ codigo_orden: codigoOrden })
      .populate('cliente_id')
      .populate('items.product_id', 'imagenes sku titulo precio')
      .lean();

    if (!pedido) {
      throw new NotFoundError(`Pedido ${codigoOrden} no encontrado`);
    }

    return pedido;
  }
}
