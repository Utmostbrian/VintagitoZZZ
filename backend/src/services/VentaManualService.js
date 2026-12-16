import mongoose from 'mongoose';
import { MANUAL_ORDER_ORIGIN, Order, Product, SOLD_ORDER_STATES } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { availableStockFilter } from '../utils/stockState.js';
import IndexNowService from './IndexNowService.js';
import ReservaService, { orderItemFrom } from './ReservaService.js';

// La venta que el dueño marca a mano en Inventario es un pedido pagado sin cliente: así la cuentan finanzas, el
// dashboard y la predicción, que leen pedidos vendidos. Solo ese pedido se puede deshacer desde Inventario.
const ACTIVE_MANUAL_SALE = { origen: MANUAL_ORDER_ORIGIN, estado_flujo: { $in: SOLD_ORDER_STATES } };

const STALE_STOCK_MESSAGE = 'La prenda cambió de estado mientras tanto. Recarga para ver cómo quedó.';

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
  if (!product) {
    const exists = await Product.exists({ _id: productId }).session(session);
    throw exists ? new AppError(409, 'NO_DISPONIBLE', STALE_STOCK_MESSAGE) : AppError.notFound('Prenda no encontrada');
  }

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

async function undoConflict(productId, session) {
  const product = await Product.findById(productId, { estado_stock: 1 }).session(session).lean();
  if (!product) return AppError.notFound('Prenda no encontrada');
  if (product.estado_stock !== 'vendida') return new AppError(409, 'NO_VENDIDA', STALE_STOCK_MESSAGE);
  return new AppError(409, 'VENTA_WEB', 'Esta prenda se vendió por un pedido web: no se puede volver a Disponible desde Inventario.');
}

// Anular un pedido pagado sale del diagrama de ORDER_TRANSITIONS a propósito: solo aplica a la venta manual, que no
// tiene cliente ni pago que devolver, y queda en el historial en vez de borrarse.
async function undoSale(productId, actor, session) {
  const now = new Date();
  const order = await Order.findOneAndUpdate(
    { ...ACTIVE_MANUAL_SALE, 'items.product_id': productId },
    { $set: { estado_flujo: 'cancelado' }, $push: { historial_estados: { estado: 'cancelado', fecha: now, actor } } },
    { session, returnDocument: 'after' },
  );
  if (!order) throw await undoConflict(productId, session);

  const product = await Product.findOneAndUpdate(
    { _id: productId, estado_stock: 'vendida' },
    { $set: { estado_stock: 'disponible', fecha_venta: null } },
    { session },
  );
  if (!product) throw new AppError(409, 'NO_VENDIDA', STALE_STOCK_MESSAGE);
  return order;
}

class VentaManualService {
  /** Disponible → vendida registra la venta; vendida → disponible la anula. */
  async cambiarEstado(productId, estadoStock, actor) {
    if (!mongoose.isValidObjectId(productId)) throw AppError.notFound('Prenda no encontrada');
    const change = estadoStock === 'vendida' ? registerSale : undoSale;
    const order = await inTransaction((session) => change(productId, actor, session));
    IndexNowService.notifyProductsChanged([productId]);
    return { estado_stock: estadoStock, codigo_orden: order.codigo_orden };
  }

  /** Marca `venta_manual` en las prendas vendidas que se pueden deshacer desde Inventario. */
  async conVentaManual(products) {
    const soldIds = products.filter((product) => product.estado_stock === 'vendida').map((product) => product._id);
    const orders = soldIds.length
      ? await Order.find({ ...ACTIVE_MANUAL_SALE, 'items.product_id': { $in: soldIds } }, { 'items.product_id': 1 }).lean()
      : [];
    const manualIds = new Set(orders.flatMap((order) => order.items.map((item) => String(item.product_id))));
    return products.map((product) => ({ ...product, venta_manual: manualIds.has(String(product._id)) }));
  }
}

export default new VentaManualService();
