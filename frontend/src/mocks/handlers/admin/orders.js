import { ORDER_TRANSITIONS } from '@vintagitozzz/database/constants';
import { db } from '../../db';
import { errorResponse } from '../../http';
import { currentUser } from '../auth';

/** Lo que cada estado nuevo hace con las prendas que el pedido todavía reserva, como PedidoService.transicionar. */
const STOCK_CHANGES = {
  confirmado: { reservado_hasta: null },
  pagado: { estado_stock: 'vendida', reservado_hasta: null, reservado_orden: null },
  cancelado: { estado_stock: 'disponible', reservado_hasta: null, reservado_orden: null },
};
// Confirmar o cobrar exige que cada prenda siga reservada por este pedido; cancelar libera solo las que lo están.
const NEEDS_EVERY_PRODUCT = new Set(['confirmado', 'pagado']);

/** Un paso del diagrama de estados del pedido; devuelve la respuesta de error o null si lo aplicó. */
export function transitionOrder(order, estado) {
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
  return null;
}
