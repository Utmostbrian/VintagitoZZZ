import mongoose from 'mongoose';
import { ADMIN_PAGE_SIZE, Order, ORDER_TRANSITIONS, Product } from '@vintagitozzz/database';
import ReservaService from './ReservaService.js';
import WhatsAppService from './WhatsAppService.js';
import EventoService from './EventoService.js';
import IndexNowService from './IndexNowService.js';
import { AppError } from '../utils/AppError.js';

// El costo de adquisición y el teléfono solo los ve el admin (TRD §5): la respuesta pública los omite.
function withoutItemCosts(order) {
  const plainOrder = order.toJSON?.() ?? order;
  const items = (plainOrder.items || []).map(({ product_id, titulo, sku, talla, precio_unitario }) => ({
    product_id: product_id?._id?.toString() ?? product_id?.toString() ?? product_id,
    titulo,
    sku,
    talla: talla ?? null,
    precio_unitario,
  }));
  const sanitized = { ...plainOrder, items };

  if (sanitized.cliente_id && typeof sanitized.cliente_id === 'object') {
    const { nombre, _id } = sanitized.cliente_id;
    sanitized.cliente_id = { _id, nombre };
  }
  delete sanitized.cliente;
  delete sanitized.costo;
  delete sanitized.mensaje_whatsapp;
  return sanitized;
}

function validarMismoContenido(pedidoExistente, datos) {
  const existingIds = (pedidoExistente.items || [])
    .map((i) => i.product_id?._id?.toString() ?? i.product_id?.toString() ?? '')
    .filter(Boolean)
    .sort();
  const requestedIds = [...(datos.ids || [])].map((id) => id?.toString?.() ?? String(id)).sort();

  if (existingIds.length !== requestedIds.length) {
    return false;
  }
  for (let idx = 0; idx < existingIds.length; idx++) {
    if (existingIds[idx] !== requestedIds[idx]) {
      return false;
    }
  }
  return true;
}

class PedidoService {
  async crear(datos, idempotencyKey) {
    if (!idempotencyKey) {
      throw AppError.badRequest('La cabecera Idempotency-Key es obligatoria');
    }

    const pedidoExistente = await Order.findOne({ idempotency_key: idempotencyKey })
      .populate('cliente_id', 'nombre')
      .lean();

    if (pedidoExistente) {
      if (!validarMismoContenido(pedidoExistente, datos)) {
        throw new AppError(
          409,
          'IDEMPOTENCIA_CONFLICTO',
          'La clave de idempotencia ya fue utilizada con una solicitud distinta',
        );
      }

      const link = pedidoExistente.mensaje_whatsapp
        ? WhatsAppService.construirEnlaceDesdeTexto(pedidoExistente.mensaje_whatsapp)
        : WhatsAppService.construirEnlace(pedidoExistente, pedidoExistente.cliente_id?.nombre);

      return {
        pedido: withoutItemCosts(pedidoExistente),
        whatsapp_url: link,
        enlace_whatsapp: link,
        idempotente: true,
      };
    }

    try {
      const { orden, cliente } = await ReservaService.reservar(datos, idempotencyKey);

      const mensajeWhatsApp = WhatsAppService.construirTextoMensaje(orden, cliente.nombre);
      orden.mensaje_whatsapp = mensajeWhatsApp;
      await orden.save();

      const enlaceWhatsApp = WhatsAppService.construirEnlace(orden, cliente.nombre);

      return {
        pedido: withoutItemCosts(orden),
        whatsapp_url: enlaceWhatsApp,
        enlace_whatsapp: enlaceWhatsApp,
        idempotente: false,
      };
    } catch (error) {
      // Concurrencia: si dos peticiones simultáneas con la misma clave compiten,
      // una puede lanzar duplicate key (11000), WriteConflict (112) o conflicto de reserva mientras la otra commitea.
      let pedidoGanador = await Order.findOne({ idempotency_key: idempotencyKey })
        .populate('cliente_id', 'nombre')
        .lean();

      if (!pedidoGanador && (error?.code === 11000 || error?.code === 112 || error?.name === 'MongoServerError' || error?.status === 409)) {
        await new Promise((r) => setTimeout(r, 80));
        pedidoGanador = await Order.findOne({ idempotency_key: idempotencyKey })
          .populate('cliente_id', 'nombre')
          .lean();
      }

      if (pedidoGanador) {
        if (!validarMismoContenido(pedidoGanador, datos)) {
          throw new AppError(
            409,
            'IDEMPOTENCIA_CONFLICTO',
            'La clave de idempotencia ya fue utilizada con una solicitud distinta',
          );
        }

        const link = pedidoGanador.mensaje_whatsapp
          ? WhatsAppService.construirEnlaceDesdeTexto(pedidoGanador.mensaje_whatsapp)
          : WhatsAppService.construirEnlace(pedidoGanador, pedidoGanador.cliente_id?.nombre);

        return {
          pedido: withoutItemCosts(pedidoGanador),
          whatsapp_url: link,
          enlace_whatsapp: link,
          idempotente: true,
        };
      }
      throw error;
    }
  }

  // Sigue el diagrama de transiciones válidas de estado y garantiza atomicidad con transacción.
  async cambiarEstado(codigo, nuevoEstado, actor) {
    const session = await mongoose.startSession();
    try {
      session.startTransaction();
      const ordenActualizada = await this.transicionar(codigo, nuevoEstado, actor, session);
      await session.commitTransaction();
      if (nuevoEstado === 'pagado') await this.notificarPago(ordenActualizada);
      return ordenActualizada;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /** Un paso del diagrama dentro de la transacción `session` del llamador; un cambio concurrente responde 409. */
  async transicionar(codigo, nuevoEstado, actor, session) {
    const orden = await Order.findOne({ codigo_orden: codigo }).session(session);
    if (!orden) {
      throw AppError.notFound(`Pedido ${codigo} no encontrado`);
    }

    const estadoActual = orden.estado_flujo;

    if (!ORDER_TRANSITIONS[estadoActual]?.includes(nuevoEstado)) {
      throw new AppError(
        409,
        'TRANSICION_INVALIDA',
        `No es posible pasar del estado '${estadoActual}' a '${nuevoEstado}'`,
      );
    }

    const productIds = (orden.items || []).map((i) => i.product_id).filter(Boolean);
    const ahora = new Date();

    if (nuevoEstado === 'confirmado' || nuevoEstado === 'pagado') {
      // Comprobar que CADA prenda continúa asociada al pedido mediante reservado_orden
      // Una acción sobre un pedido viejo no debe modificar una reserva nueva.
      const prendasAsociadas = await Product.find({
        _id: { $in: productIds },
        reservado_orden: orden._id,
      }).session(session);

      if (prendasAsociadas.length !== productIds.length) {
        throw new AppError(
          409,
          'CONFLICTO_INVENTARIO',
          'Una o más prendas ya no están reservadas por este pedido',
        );
      }

      if (nuevoEstado === 'confirmado') {
        orden.reserva_expira = null;
        await Product.updateMany(
          { _id: { $in: productIds }, reservado_orden: orden._id },
          { $set: { reservado_hasta: null } },
          { session },
        );
      } else if (nuevoEstado === 'pagado') {
        orden.fecha_pago = ahora;
        await Product.updateMany(
          { _id: { $in: productIds }, reservado_orden: orden._id },
          {
            $set: {
              estado_stock: 'vendida',
              fecha_venta: ahora,
              reservado_hasta: null,
              reservado_orden: null,
            },
          },
          { session },
        );
      }
    } else if (nuevoEstado === 'cancelado') {
      // Solo libera prendas asociadas explícitamente a este pedido
      await Product.updateMany(
        { _id: { $in: productIds }, reservado_orden: orden._id },
        {
          $set: {
            estado_stock: 'disponible',
            reservado_hasta: null,
            reservado_orden: null,
          },
        },
        { session },
      );
    }

    // Concurrencia optimista: asegurar que otra solicitud no haya cambiado el estado en medio
    const ordenActualizada = await Order.findOneAndUpdate(
      { _id: orden._id, estado_flujo: estadoActual },
      {
        $set: {
          estado_flujo: nuevoEstado,
          reserva_expira: nuevoEstado === 'confirmado' ? null : orden.reserva_expira,
          fecha_pago: nuevoEstado === 'pagado' ? ahora : orden.fecha_pago,
        },
        $push: {
          historial_estados: {
            estado: nuevoEstado,
            fecha: ahora,
            actor,
          },
        },
      },
      { session, returnDocument: 'after' },
    );

    if (!ordenActualizada) {
      throw new AppError(
        409,
        'CONFLICTO_CONCURRENCIA',
        'El pedido fue modificado por otra solicitud simultánea',
      );
    }

    return ordenActualizada;
  }

  /** Avisos de una venta ya confirmada en la base: IndexNow y GA4. */
  async notificarPago(orden) {
    IndexNowService.notifyProductsChanged((orden.items || []).map((i) => i.product_id).filter(Boolean));
    try {
      await EventoService.enviarCompra(orden);
    } catch {
      // Un fallo de GA4 no debe interrumpir el cambio de estado
    }
  }

  async listar(filtros = {}) {
    const { estado, desde, hasta, limite = ADMIN_PAGE_SIZE.default, pagina = 1 } = filtros;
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
      datos: pedidos,
      total,
      pagina: parseInt(pagina, 10),
      limite: parseInt(limite, 10),
    };
  }
}

export default new PedidoService();
