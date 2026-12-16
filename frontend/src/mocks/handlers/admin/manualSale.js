import { MANUAL_ORDER_ORIGIN, ORDER_RETURN_REASON } from '@vintagitozzz/database/constants';
import { http, HttpResponse } from 'msw';
import { db, SOLD_STATES } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { currentUser, requireRole } from '../auth';
import { nextOrderCode, orderItemFrom } from '../orders';
import { transitionOrder } from './orders';

/**
 * Estado de la prenda desde la columna Estado de Inventario, como VentaManualService del Core API: Agotado registra un
 * pedido pagado sin cliente, Disponible devuelve la venta (manual o web) y una prenda reservada sigue a su pedido.
 */
const STALE_STOCK_MESSAGE = 'La prenda cambió de estado mientras tanto. Recarga para ver cómo quedó.';
const MANUAL_TARGETS = ['disponible', 'vendida'];
const STEPS_TO_PAID = { pendiente: ['confirmado', 'pagado'], confirmado: ['pagado'] };

const staleStock = (codigo) => errorResponse(409, codigo, STALE_STOCK_MESSAGE);
const changed = (estado_stock, order) => HttpResponse.json({ estado_stock, codigo_orden: order.codigo_orden });

function registerSale(product) {
  if (effectiveStock(product) !== 'disponible') return staleStock('NO_DISPONIBLE');
  const now = new Date().toISOString();
  Object.assign(product, { estado_stock: 'vendida', fecha_venta: now, reservado_hasta: null, reservado_orden: null });
  const order = {
    _id: `ord-${crypto.randomUUID()}`,
    codigo_orden: nextOrderCode(),
    cliente_id: null,
    items: [orderItemFrom(product)],
    total: product.precio,
    estado_flujo: 'pagado',
    fecha_pago: now,
    historial_estados: [{ estado: 'pagado', fecha: now, actor: currentUser().id }],
    origen: MANUAL_ORDER_ORIGIN,
    createdAt: now,
  };
  db.orders.push(order);
  return changed('vendida', order);
}

function returnSale(product) {
  const order = db.orders.find(
    (item) => SOLD_STATES.has(item.estado_flujo) && item.items.some((orderItem) => orderItem.product_id === product._id),
  );
  if (!order) return staleStock('NO_VENDIDA');
  const soleItem = order.items.length === 1;
  if (soleItem) {
    order.estado_flujo = 'cancelado';
  } else {
    const item = order.items.find((orderItem) => orderItem.product_id === product._id);
    order.items = order.items.filter((orderItem) => orderItem !== item);
    order.total -= item.precio_unitario;
  }
  order.historial_estados.push({
    estado: order.estado_flujo,
    fecha: new Date().toISOString(),
    actor: currentUser().id,
    ...(order.origen !== MANUAL_ORDER_ORIGIN && { motivo: ORDER_RETURN_REASON }),
  });
  Object.assign(product, { estado_stock: 'disponible', fecha_venta: null });
  return changed('disponible', order);
}

function changeReservation(product, target) {
  const order = db.orders.find((item) => item._id === product.reservado_orden);
  const steps = target === 'vendida' ? STEPS_TO_PAID[order?.estado_flujo] : ['cancelado'];
  if (!order || !steps) return staleStock('NO_RESERVADA');
  for (const step of steps) {
    const failed = transitionOrder(order, step);
    if (failed) return failed;
  }
  return changed(target, order);
}

export const manualSaleHandlers = [
  http.patch(apiPath('/api/admin/productos/:id/estado'), async ({ params, request }) => {
    const denied = requireRole(['admin']);
    if (denied) return denied;
    const { estado_stock: target, estado_actual: seenState } = await request.json();
    if (!MANUAL_TARGETS.includes(target)) return errorResponse(422, 'DATOS_INVALIDOS', 'Elige Disponible o Agotado');
    const product = db.products.find((item) => item._id === params.id);
    if (!product) return errorResponse(404, 'NO_ENCONTRADO', 'Prenda no encontrada');
    const current = effectiveStock(product);
    if (current !== seenState) return staleStock('ESTADO_CAMBIADO');
    if (current === 'reservada') return changeReservation(product, target);
    return target === 'vendida' ? registerSale(product) : returnSale(product);
  }),
];
