import mongoose from 'mongoose';
import { MANUAL_ORDER_ORIGIN, Order, ORDER_RETURN_REASON, Product, SOLD_ORDER_STATES } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { availableStockFilter, effectiveStockState } from '../utils/stockState.js';
import IndexNowService from './IndexNowService.js';
import PedidoService from './PedidoService.js';
import ReservaService, { orderItemFrom } from './ReservaService.js';

// La columna Estado de Inventario es la única vía con la que el admin cambia el estado de una prenda. La venta que
// marca a mano es un pedido pagado sin cliente: así la cuentan finanzas, el dashboard y la predicción, que leen pedidos
// vendidos.

const STALE_STOCK_MESSAGE = 'La prenda cambió de estado mientras tanto. Recarga para ver cómo quedó.';
const staleStock = (code) => new AppError(409, code, STALE_STOCK_MESSAGE);

// Pasos del diagrama de pedidos que llevan una reserva a pagada en una sola acción.
const STEPS_TO_PAID = { pendiente: ['confirmado', 'pagado'], confirmado: ['pagado'] };

async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

async function registerSale(productId, actor, session) {
  const now = new Date();
  const product = await Product.findOneAndUpdate(
    { _id: productId, ...availableStockFilter(now) },
    { $set: { estado_stock: 'vendida', fecha_venta: now, reservado_hasta: null, reservado_orden: null } },
    { session, returnDocument: 'after' },
  ).select('+costo');
  if (!product) throw staleStock('NO_DISPONIBLE');

  const [order] = await Order.create(
    [{
      codigo_orden: await ReservaService.siguienteCodigo(session),
      cliente_id: null,
      items: [orderItemFrom(product)],
      total: product.precio,
      estado_flujo: 'pagado',
      fecha_pago: now,
      historial_estados: [{ estado: 'pagado', fecha: now, actor }],
      origen: MANUAL_ORDER_ORIGIN,
    }],
    { session },
  );
  return order;
}

// Anular un pedido vendido sale del diagrama de ORDER_TRANSITIONS a propósito: es la devolución de la prenda (o el
// error de una venta manual) y queda en el historial en vez de borrarse. Si el pedido trae más prendas, solo sale esta
// y su precio: finanzas suma tanto los ítems como el total del pedido, y las otras prendas siguen vendidas.
async function returnSale(productId, actor, session) {
  const order = await Order.findOne({ 'estado_flujo': { $in: SOLD_ORDER_STATES }, 'items.product_id': productId })
    .session(session);
  if (!order) throw staleStock('NO_VENDIDA');

  const soleItem = order.items.length === 1;
  const item = order.items.find((orderItem) => String(orderItem.product_id) === productId);
  const change = soleItem
    ? { $set: { estado_flujo: 'cancelado' } }
    : { $pull: { items: { product_id: item.product_id } }, $inc: { total: -item.precio_unitario } };
  const entry = {
    estado: soleItem ? 'cancelado' : order.estado_flujo,
    fecha: new Date(),
    actor,
    ...(order.origen !== MANUAL_ORDER_ORIGIN && { motivo: ORDER_RETURN_REASON }),
  };
  const updated = await Order.findOneAndUpdate(
    { '_id': order._id, 'estado_flujo': order.estado_flujo, 'items.product_id': item.product_id },
    { ...change, $push: { historial_estados: entry } },
    { session },
  );
  const product = updated && await Product.findOneAndUpdate(
    { _id: productId, estado_stock: 'vendida' },
    { $set: { estado_stock: 'disponible', fecha_venta: null } },
    { session },
  );
  if (!product) throw staleStock('NO_VENDIDA');
  return order;
}

// La prenda reservada sigue a su pedido: Agotado lo cobra (confirmándolo antes si hace falta) y Disponible lo
// cancela, con las mismas reglas de PedidoService. Ambos cambios valen para todas las prendas del pedido.
async function changeReservation(product, estadoStock, actor, session) {
  const order = product.reservado_orden
    && await Order.findById(product.reservado_orden, { codigo_orden: 1, estado_flujo: 1 }).session(session);
  const steps = estadoStock === 'vendida' ? STEPS_TO_PAID[order?.estado_flujo] : ['cancelado'];
  if (!order || !steps) throw staleStock('NO_RESERVADA');
  let updated;
  for (const step of steps) updated = await PedidoService.transicionar(order.codigo_orden, step, actor, session);
  return updated;
}

async function changeStock(productId, { estado_stock: estadoStock, estado_actual: seenState }, actor, session) {
  const product = await Product.findById(productId, { estado_stock: 1, reservado_hasta: 1, reservado_orden: 1 })
    .session(session)
    .lean();
  if (!product) throw AppError.notFound('Prenda no encontrada');
  const currentState = effectiveStockState(product);
  if (currentState !== seenState) throw staleStock('ESTADO_CAMBIADO');
  if (currentState === 'reservada') return changeReservation(product, estadoStock, actor, session);
  return estadoStock === 'vendida' ? registerSale(productId, actor, session) : returnSale(productId, actor, session);
}

class VentaManualService {
  /** Disponible ↔ Agotado desde Inventario: venta manual, devolución o el cobro o la cancelación de la reserva. */
  async cambiarEstado(productId, change, actor) {
    if (!mongoose.isValidObjectId(productId)) throw AppError.notFound('Prenda no encontrada');
    const order = await inTransaction((session) => changeStock(productId, change, actor, session));
    if (order.estado_flujo === 'pagado' && order.origen !== MANUAL_ORDER_ORIGIN) await PedidoService.notificarPago(order);
    else IndexNowService.notifyProductsChanged([productId]);
    return { estado_stock: change.estado_stock, codigo_orden: order.codigo_orden };
  }
}

export default new VentaManualService();
