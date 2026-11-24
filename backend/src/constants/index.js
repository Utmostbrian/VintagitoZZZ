export const ROLES = {
  ADMIN: 'admin',
  CURADOR: 'curador'
};

export const STOCK_STATUS = {
  DISPONIBLE: 'disponible',
  RESERVADA: 'reservada',
  VENDIDA: 'vendida'
};

export const PUB_STATUS = {
  BORRADOR: 'borrador',
  PROGRAMADA: 'programada',
  PUBLICADA: 'publicada'
};

export const ORDER_STATUS = {
  PENDIENTE: 'pendiente',
  CONFIRMADO: 'confirmado',
  PAGADO: 'pagado',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado'
};

export const VALID_ORDER_TRANSITIONS = {
  [ORDER_STATUS.PENDIENTE]: [ORDER_STATUS.CONFIRMADO, ORDER_STATUS.CANCELADO],
  [ORDER_STATUS.CONFIRMADO]: [ORDER_STATUS.PAGADO, ORDER_STATUS.CANCELADO],
  [ORDER_STATUS.PAGADO]: [ORDER_STATUS.ENTREGADO],
  [ORDER_STATUS.ENTREGADO]: [],
  [ORDER_STATUS.CANCELADO]: []
};

export const DOCUMENT_TYPES = {
  COMPROBANTE_PAGO: 'comprobante_pago',
  RECIBO_COMPRA: 'recibo_compra',
  FACTURA: 'factura',
  OTRO: 'otro'
};

export const CUSTOMER_SEGMENTS = {
  RECURRENTE: 'recurrente',
  NUEVO: 'nuevo',
  EN_RIESGO: 'en_riesgo',
  INACTIVO: 'inactivo'
};

export const EVENT_TYPES = [
  'view_item_list',
  'select_item',
  'view_item',
  'add_to_cart',
  'begin_checkout',
  'purchase'
];

export const ASSISTANT_QUERIES = [
  'ventas_periodo',
  'ganancia_periodo',
  'inventario_estado',
  'inventario_antiguedad',
  'mas_vendidos',
  'sell_through',
  'dias_hasta_venta',
  'clientes_segmento',
  'pedidos_estado',
  'kpi_resumen',
  'prediccion_demanda'
];

export const SITE_BLOCKS = ['portada', 'estilos', 'destacados', 'redes'];
