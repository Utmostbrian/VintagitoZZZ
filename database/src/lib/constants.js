/** Estados, catálogos cerrados y límites del dominio del PRD v1.4 y del TRD v1.4 §3. */
export const ROLES = ['admin', 'curador'];

export const STOCK_STATES = ['disponible', 'reservada', 'vendida'];
export const PUBLICATION_STATES = ['borrador', 'programada', 'publicada'];

export const ORDER_STATES = ['pendiente', 'confirmado', 'pagado', 'entregado', 'cancelado'];
export const SOLD_ORDER_STATES = ['pagado', 'entregado'];
export const RESERVED_ORDER_STATES = ['pendiente', 'confirmado'];
export const ORDER_TRANSITIONS = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['pagado', 'cancelado'],
  pagado: ['entregado'],
  entregado: [],
  cancelado: [],
};
export const ORDER_ORIGINS = ['web', 'importado'];

export const CUSTOMER_SEGMENTS = ['recurrente', 'nuevo', 'en_riesgo', 'inactivo'];
export const DOCUMENT_TYPES = ['comprobante_pago', 'recibo_compra', 'factura', 'otro'];
export const MAX_DOCUMENT_CATEGORY_LENGTH = 100;
export const EVENT_TYPES = ['view_item_list', 'select_item', 'view_item', 'add_to_cart', 'begin_checkout', 'purchase'];
export const SOCIAL_PLATFORMS = ['instagram', 'tiktok', 'facebook'];
export const SOCIAL_POST_ORIGINS = ['api', 'manual'];
export const FORECAST_ORIGINS = ['modelo', 'promedio_movil'];
