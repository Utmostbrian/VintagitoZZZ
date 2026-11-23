/** Textos visibles de los estados del pedido (TRD 3, «orders.estado_flujo»). */
export const ORDER_STATUS_LABELS = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  pagado: 'Pagado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

/** Textos visibles de los segmentos RFM del PRD. */
export const SEGMENT_LABELS = {
  nuevo: 'Nuevo',
  recurrente: 'Recurrente',
  en_riesgo: 'En riesgo',
  inactivo: 'Inactivo',
};

export const statusLabel = (status) => ORDER_STATUS_LABELS[status] ?? status;

/** Convierte un mapa { valor: etiqueta } en opciones de SelectField. */
export const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }));
