import { Order, Product } from '../models/index.js';
import ReservaService from './ReservaService.js';
import WhatsAppService from './WhatsAppService.js';
import EventoService from './EventoService.js';
import { AppError } from '../utils/AppError.js';

class PedidoService {
  /**
   * Creacion de pedido con garantia de idempotencia y enlace de WhatsApp.
   */
  async crear(datos, idempotencyKey) {
    if (!idempotencyKey) {
      throw AppError.badRequest('La cabecera Idempotency-Key es obligatoria');
    }

    // Comprobacion de idempotencia
    const pedidoExistente = await Order.findOne({ idempotency_key: idempotencyKey })
      .populate('cliente_id', 'nombre telefono')
      .lean();

    if (pedidoExistente) {
      return {
        pedido: pedidoExistente,
        enlace_whatsapp: pedidoExistente.mensaje_whatsapp
          ? WhatsAppService.construirEnlaceDesdeTexto(pedidoExistente.mensaje_whatsapp)
          : WhatsAppService.construirEnlace(pedidoExistente, pedidoExistente.cliente_id?.nombre),
        idempotente: true,
      };
    }

    const { orden, cliente } = await ReservaService.reservar(datos, idempotencyKey);

    const mensajeWhatsApp = WhatsAppService.construirTextoMensaje(orden, cliente.nombre);
    orden.mensaje_whatsapp = mensajeWhatsApp;
    await orden.save();

    const enlaceWhatsApp = WhatsAppService.construirEnlace(orden, cliente.nombre);

    return {
      pedido: orden,
      enlace_whatsapp: enlaceWhatsApp,
      idempotente: false,
    };
  }

  /**
   * Cambia el estado del pedido siguiendo el diagrama de transiciones validas.
   */
  async cambiarEstado(codigo, nuevoEstado, actor = 'admin') {
    const orden = await Order.findOne({ codigo_orden: codigo });
    if (!orden) {
      throw AppError.notFound(`Pedido ${codigo} no encontrado`);
    }

    const estadoActual = orden.estado_flujo;

    const transicionesValidas = {
      pendiente: ['confirmado', 'cancelado'],
      confirmado: ['pagado', 'cancelado'],
      pagado: ['entregado'],
      entregado: [],
      cancelado: [],
    };

    if (!transicionesValidas[estadoActual] || !transicionesValidas[estadoActual].includes(nuevoEstado)) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No es posible pasar del estado '${estadoActual}' a '${nuevoEstado}'`
      );
    }

    const ahora = new Date();
    orden.estado_flujo = nuevoEstado;
    orden.historial_estados.push({
      estado: nuevoEstado,
      fecha: ahora,
      actor,
    });

    const productIds = orden.items.map((i) => i.product_id);

    if (nuevoEstado === 'confirmado') {
      orden.reserva_expira = null;
      await Product.updateMany(
        { _id: { $in: productIds } },
        { $set: { reservado_hasta: null } }
      );
    } else if (nuevoEstado === 'pagado') {
      orden.fecha_pago = ahora;
      await Product.updateMany(
        { _id: { $in: productIds } },
        {
          $set: {
            estado_stock: 'vendida',
            fecha_venta: ahora,
            reservado_hasta: null,
            reservado_orden: null,
          },
        }
      );

      // Disparar evento de conversion purchase a GA4 Measurement Protocol
      try {
        await EventoService.enviarCompra(orden);
      } catch (_err) {
        // Tolerancia a fallos: no interrumpe el flujo principal
      }
    } else if (nuevoEstado === 'cancelado') {
      await Product.updateMany(
        { _id: { $in: productIds } },
        {
          $set: {
            estado_stock: 'disponible',
            reservado_hasta: null,
            reservado_orden: null,
          },
        }
      );
    }

    await orden.save();
    return orden;
  }

  /**
   * Bandeja de pedidos para el panel con filtros.
   */
  async listar(filtros = {}) {
    const { estado, desde, hasta, limite = 50, pagina = 1 } = filtros;
    const query = {};

    if (estado) query.estado_flujo = estado;

    if (desde || hasta) {
      query.createdAt = {};
      if (desde) query.createdAt.$gte = new Date(desde);
      if (hasta) query.createdAt.$lte = new Date(hasta);
    }

    const skip = (Math.max(parseInt(pagina, 10), 1) - 1) * parseInt(limite, 10);

    const [pedidos, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limite, 10))
        .populate('cliente_id', 'nombre telefono segmento')
        .lean(),
      Order.countDocuments(query),
    ]);

    return {
      pedidos,
      total,
      pagina: parseInt(pagina, 10),
      total_paginas: Math.ceil(total / parseInt(limite, 10)),
    };
  }
}

export default new PedidoService();
