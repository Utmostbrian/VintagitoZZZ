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
/** Venta marcada a mano desde Inventario: el pedido no viene de la web ni de un import. */
export const MANUAL_ORDER_ORIGIN = 'manual';
export const ORDER_ORIGINS = ['web', 'importado', MANUAL_ORDER_ORIGIN];
/** Motivo del historial cuando el admin devuelve a Disponible una prenda vendida por un pedido web. */
export const ORDER_RETURN_REASON = 'devolucion';

export const CUSTOMER_SEGMENTS = ['recurrente', 'nuevo', 'en_riesgo', 'inactivo'];
export const DOCUMENT_TYPES = ['comprobante_pago', 'recibo_compra', 'factura', 'otro'];
export const EVENT_TYPES = ['view_item_list', 'select_item', 'view_item', 'add_to_cart', 'begin_checkout', 'purchase'];
// Bloque de site_content con el envío y las devoluciones que se publican en el JSON-LD y el feed de Merchant Center.
export const MERCHANT_POLICIES_BLOCK = 'politicas_comerciales';
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
// Cabecera con la que la ruta /api/* de Vercel se identifica ante el Core API (valor: PROXY_SECRET de cada lado).
export const PROXY_SECRET_HEADER = 'x-proxy-secret';

export const SOCIAL_PLATFORMS = ['instagram', 'tiktok', 'facebook'];
export const SOCIAL_POST_ORIGINS = ['api', 'manual'];
export const FORECAST_ORIGINS = ['modelo', 'promedio_movil'];

export const MAX_DOCUMENT_CATEGORY_LENGTH = 100;
export const MAX_TAXONOMY_NAME_LENGTH = 100;
export const MAX_PRODUCT_TITLE_LENGTH = 120;
export const MAX_PRODUCT_IDS_PER_REQUEST = 50;
export const PRODUCT_CONDITION_RANGE = { min: 1, max: 10 };
export const PRODUCT_CONDITION_MESSAGE = `El estado va de ${PRODUCT_CONDITION_RANGE.min} a ${PRODUCT_CONDITION_RANGE.max}`;
export const MAX_ALT_TEXT_LENGTH = 300;
export const MAX_ASSISTANT_MESSAGE_LENGTH = 500;
// Turnos previos que el Chat IA manda como contexto para entender repreguntas, y largo máximo de cada uno.
export const MAX_ASSISTANT_HISTORY_TURNS = 6;
export const MAX_ASSISTANT_HISTORY_TEXT_LENGTH = 1500;

export const MAX_ITEMS_PER_ORDER = 20;
export const MAX_CUSTOMER_NAME_LENGTH = 200;
// Formato internacional sin separadores, con código de país (E.164: hasta 15 dígitos).
export const PHONE_DIGITS_LENGTH = { min: 8, max: 15 };
export const PHONE_DIGITS_PATTERN = new RegExp(`^\\d{${PHONE_DIGITS_LENGTH.min},${PHONE_DIGITS_LENGTH.max}}$`);
export const PHONE_FORMAT_MESSAGE = `El teléfono debe llevar código de país y tener entre ${PHONE_DIGITS_LENGTH.min} y ${PHONE_DIGITS_LENGTH.max} dígitos`;
export const MAX_TRACKING_FIELD_LENGTH = 100;

export const PRODUCT_PAGE_SIZE = { default: 24, max: 60 };
export const ADMIN_PAGE_SIZE = { default: 50, max: 100 };

export const CUSTOMER_AT_RISK_AFTER_DAYS = 60;
export const CUSTOMER_INACTIVE_AFTER_DAYS = 120;
export const RECURRING_CUSTOMER_MIN_ORDERS = 2;

export const INVENTORY_REVIEW_AFTER_DAYS = 60;
export const INVENTORY_AGE_BUCKETS_DAYS = [30, INVENTORY_REVIEW_AFTER_DAYS, 90];
