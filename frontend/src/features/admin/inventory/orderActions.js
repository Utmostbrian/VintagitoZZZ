import { ORDER_TRANSITIONS } from '@vintagitozzz/database/constants';

export const ORDER_STATE_LABELS = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  pagado: 'Pagado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

/** Cambios de estado que Inventario ofrece sobre el pedido de una prenda reservada; «entregado» queda fuera: la prenda ya está agotada. */
export const ORDER_ACTIONS = {
  confirmado: { label: 'Confirmar', title: '¿Confirmar pedido?', effect: 'se confirma la reserva' },
  pagado: { label: 'Marcar vendida', title: '¿Marcar vendida?', effect: 'se registra la venta' },
  cancelado: { label: 'Cancelar pedido', title: '¿Cancelar pedido?', effect: 'se libera la reserva' },
};

export const orderActionsFor = (order) => (ORDER_TRANSITIONS[order.estado_flujo] ?? []).filter((target) => ORDER_ACTIONS[target]);

const garmentCount = (count) => `${count} ${count === 1 ? 'prenda' : 'prendas'}`;

/** El cambio vale para el pedido entero: el aviso lo dice y cuenta sus prendas. */
export const orderActionMessage = ({ codigo_orden: code, prendas }, target) =>
  `Afecta al pedido ${code} completo, con ${garmentCount(prendas)}: ${ORDER_ACTIONS[target].effect}.`;
