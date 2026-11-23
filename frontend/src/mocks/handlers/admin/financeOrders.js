import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { RESERVED_STATES, db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { currentUser } from '../auth';
import { customerPurchases, customerSegment, findOrder, findProduct, isWithin, readRange, requireAdmin } from './financeShared';

/** Máquina de estados del pedido (RF-18). Cualquier otro salto responde 409. */
const ORDER_TRANSITIONS = Object.freeze({
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['pagado', 'cancelado'],
  pagado: ['entregado'],
  entregado: [],
  cancelado: [],
});

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const customerName = (id) => db.customers.find((customer) => customer._id === id)?.nombre ?? null;
// siguientes_estados evita que el panel repita la máquina de estados del servidor.
const withCustomer = (order) => ({
  ...order,
  cliente: { _id: order.cliente_id, nombre: customerName(order.cliente_id) },
  siguientes_estados: ORDER_TRANSITIONS[order.estado_flujo] ?? [],
  reserva_extensible: RESERVED_STATES.has(order.estado_flujo),
});
const reservedProducts = (order) =>
  order.items.map((item) => findProduct(item.product_id)).filter((product) => product?.reservado_orden === order._id);

/** Al pagar, las prendas pasan a vendidas; al cancelar, vuelven a disponibles (RF-18). */
function applyStockEffects(order, nextState, now) {
  const products = reservedProducts(order);
  if (nextState === 'pagado') {
    order.fecha_pago = now;
    products.forEach((product) => Object.assign(product, { estado_stock: 'vendida', fecha_venta: now, reservado_hasta: null, reservado_orden: null }));
  }
  if (nextState === 'cancelado') {
    products.forEach((product) => Object.assign(product, { estado_stock: 'disponible', reservado_hasta: null, reservado_orden: null }));
  }
}

function changeState(order, nextState) {
  const allowed = ORDER_TRANSITIONS[order.estado_flujo] ?? [];
  if (!allowed.includes(nextState)) {
    return errorResponse(409, 'TRANSICION_INVALIDA', `El pedido no puede pasar de ${order.estado_flujo} a ${nextState}`, {
      estado_actual: order.estado_flujo,
      permitidos: allowed,
    });
  }
  const now = new Date().toISOString();
  applyStockEffects(order, nextState, now);
  order.estado_flujo = nextState;
  order.historial_estados.push({ estado: nextState, fecha: now, actor: currentUser().id });
  return HttpResponse.json(withCustomer(order));
}

function extendReservation(order) {
  if (!RESERVED_STATES.has(order.estado_flujo)) {
    return errorResponse(409, 'RESERVA_NO_EXTENSIBLE', 'Solo se extiende la reserva de un pedido pendiente o confirmado');
  }
  const until = new Date(Date.now() + env.mockReservationMinutes * 60_000).toISOString();
  order.reserva_expira = until;
  reservedProducts(order).forEach((product) => Object.assign(product, { reservado_hasta: until, reservado_orden: order._id }));
  return HttpResponse.json(withCustomer(order));
}

function customerSummary(customer) {
  const purchases = customerPurchases(customer._id);
  const { telefono: _phone, consentimiento: _consent, ...visible } = customer;
  return {
    ...visible,
    segmento: customerSegment(purchases),
    compras: purchases.length,
    total_comprado: purchases.reduce((sum, order) => sum + order.total, 0),
  };
}

export const financeOrderHandlers = [
  http.get(apiPath('/api/admin/pedidos'), ({ request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const url = new URL(request.url);
    const state = url.searchParams.get('estado');
    const range = readRange(url);
    const items = db.orders
      .filter((order) => (!state || order.estado_flujo === state) && isWithin(order.createdAt, range))
      .sort(byNewest)
      .map(withCustomer);
    return HttpResponse.json({ items, total: items.length });
  }),

  http.patch(apiPath('/api/admin/pedidos/:code'), async ({ params, request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const order = findOrder(params.code);
    if (!order) return errorResponse(404, 'PEDIDO_NO_ENCONTRADO', 'El pedido no existe');
    const body = await request.json();
    if (body.extender_reserva) return extendReservation(order);
    if (body.estado_flujo) return changeState(order, body.estado_flujo);
    return errorResponse(422, 'DATOS_INVALIDOS', 'Indica estado_flujo o extender_reserva');
  }),

  http.get(apiPath('/api/admin/clientes'), () => {
    const denied = requireAdmin();
    if (denied) return denied;
    const items = db.customers.map(customerSummary).sort((a, b) => a.nombre.localeCompare(b.nombre));
    return HttpResponse.json({ items, total: items.length });
  }),

  http.get(apiPath('/api/admin/clientes/:id'), ({ params }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const customer = db.customers.find((item) => item._id === params.id);
    if (!customer) return errorResponse(404, 'CLIENTE_NO_ENCONTRADO', 'El cliente no existe');
    const orders = db.orders.filter((order) => order.cliente_id === customer._id).sort(byNewest);
    return HttpResponse.json({
      ...customerSummary(customer),
      pedidos: orders.map(({ codigo_orden, estado_flujo, total, createdAt, origen }) => ({ codigo_orden, estado_flujo, total, createdAt, origen })),
    });
  }),
];
