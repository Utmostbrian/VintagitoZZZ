import { MANUAL_ORDER_ORIGIN } from '@vintagitozzz/database/constants';
import { http, HttpResponse } from 'msw';
import { db, SOLD_STATES } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { currentUser, requireRole } from '../auth';
import { nextOrderCode, orderItemFrom } from '../orders';

/**
 * Estado manual de la prenda desde Inventario, como VentaManualService del Core API: Agotado registra un pedido
 * pagado sin cliente (lo cuentan finanzas, el dashboard y la predicción) y Disponible anula solo ese pedido.
 */
const STALE_STOCK_MESSAGE = 'La prenda cambió de estado mientras tanto. Recarga para ver cómo quedó.';
const WEB_SALE_MESSAGE = 'Esta prenda se vendió por un pedido web: no se puede volver a Disponible desde Inventario.';
const MANUAL_TARGETS = ['disponible', 'vendida'];

const staleStock = (codigo) => errorResponse(409, codigo, STALE_STOCK_MESSAGE);
const changed = (estado_stock, order) => HttpResponse.json({ estado_stock, codigo_orden: order.codigo_orden });

const activeManualSale = (product) =>
  db.orders.find(
    (order) =>
      order.origen === MANUAL_ORDER_ORIGIN &&
      SOLD_STATES.has(order.estado_flujo) &&
      order.items.some((item) => item.product_id === product._id),
  );

/** Como conVentaManual del Core API: solo el admin recibe si la prenda vendida se puede volver a Disponible. */
export const withManualSale = (product) =>
  currentUser()?.rol === 'admin' ? { ...product, venta_manual: product.estado_stock === 'vendida' && Boolean(activeManualSale(product)) } : product;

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

function undoSale(product) {
  const order = activeManualSale(product);
  if (!order) {
    return product.estado_stock === 'vendida' ? errorResponse(409, 'VENTA_WEB', WEB_SALE_MESSAGE) : staleStock('NO_VENDIDA');
  }
  order.estado_flujo = 'cancelado';
  order.historial_estados.push({ estado: 'cancelado', fecha: new Date().toISOString(), actor: currentUser().id });
  Object.assign(product, { estado_stock: 'disponible', fecha_venta: null });
  return changed('disponible', order);
}

export const manualSaleHandlers = [
  http.patch(apiPath('/api/admin/productos/:id/estado'), async ({ params, request }) => {
    const denied = requireRole(['admin']);
    if (denied) return denied;
    const { estado_stock: target } = await request.json();
    if (!MANUAL_TARGETS.includes(target)) return errorResponse(422, 'DATOS_INVALIDOS', 'Elige Disponible o Agotado');
    const product = db.products.find((item) => item._id === params.id);
    if (!product) return errorResponse(404, 'NO_ENCONTRADO', 'Prenda no encontrada');
    return target === 'vendida' ? registerSale(product) : undoSale(product);
  }),
];
