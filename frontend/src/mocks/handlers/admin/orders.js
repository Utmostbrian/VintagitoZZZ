import { ORDER_TRANSITIONS } from '@vintagitozzz/database/constants';
import { http, HttpResponse } from 'msw';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { currentUser, requireRole } from '../auth';

/** Lo que cada estado nuevo hace con las prendas que el pedido todavía reserva, como PedidoService.cambiarEstado. */
const STOCK_CHANGES = {
  confirmado: { reservado_hasta: null },
  pagado: { estado_stock: 'vendida', reservado_hasta: null, reservado_orden: null },
  cancelado: { estado_stock: 'disponible', reservado_hasta: null, reservado_orden: null },
};
// Confirmar o cobrar exige que cada prenda siga reservada por este pedido; cancelar libera solo las que lo están.
const NEEDS_EVERY_PRODUCT = new Set(['confirmado', 'pagado']);

/** Cambio de estado de un pedido (TRD §4): solo el admin, con las transiciones del diagrama. */
export const orderAdminHandlers = [
  http.patch(apiPath('/api/admin/pedidos/:codigo'), async ({ params, request }) => {
    const denied = requireRole(['admin']);
    if (denied) return denied;
    const order = db.orders.find((item) => item.codigo_orden === params.codigo);
    if (!order) return errorResponse(404, 'NO_ENCONTRADO', `Pedido ${params.codigo} no encontrado`);
    const { estado } = await request.json();
    if (!ORDER_TRANSITIONS[order.estado_flujo]?.includes(estado)) {
      return errorResponse(409, 'TRANSICION_INVALIDA', `No es posible pasar del estado '${order.estado_flujo}' a '${estado}'`);
    }
    const reserved = db.products.filter((product) => product.reservado_orden === order._id);
    if (NEEDS_EVERY_PRODUCT.has(estado) && reserved.length !== order.items.length) {
      return errorResponse(409, 'CONFLICTO_INVENTARIO', 'Una o más prendas ya no están reservadas por este pedido');
    }
    const now = new Date().toISOString();
    reserved.forEach((product) => Object.assign(product, STOCK_CHANGES[estado], estado === 'pagado' ? { fecha_venta: now } : {}));
    if (estado === 'pagado') order.fecha_pago = now;
    order.estado_flujo = estado;
    order.historial_estados.push({ estado, fecha: now, actor: currentUser().id });
    return HttpResponse.json(order);
  }),
];
