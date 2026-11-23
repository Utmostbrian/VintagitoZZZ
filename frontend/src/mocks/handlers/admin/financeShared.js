import { ROLES } from '@/context/AuthContext';
import { SOLD_STATES, db } from '../../db';
import { requireRole } from '../auth';

export const DAY_MS = 24 * 60 * 60_000;

// Cortes RFM propuestos por el PRD (sección «Segmentos de cliente»); se revisan cada trimestre.
const AT_RISK_DAYS = 90;
const INACTIVE_DAYS = AT_RISK_DAYS * 2;

/** Finanzas es solo para el administrador (TRD §4, «Endpoints del panel»). */
export const requireAdmin = () => requireRole([ROLES.admin]);

export const sum = (values) => values.reduce((total, value) => total + value, 0);

export const toDay = (date) => new Date(date).toISOString().slice(0, 10);

const parseDay = (value, endOfDay) => (value ? new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`) : null);

/** Lee `desde` y `hasta` (YYYY-MM-DD, ambos incluidos) de la URL de la petición. */
export function readRange(url) {
  return { from: parseDay(url.searchParams.get('desde'), false), to: parseDay(url.searchParams.get('hasta'), true) };
}

export function isWithin(value, { from, to }) {
  if (!value) return false;
  const time = new Date(value);
  return (!from || time >= from) && (!to || time <= to);
}

export const findOrder = (code) => db.orders.find((order) => order.codigo_orden === code);
export const findProduct = (id) => db.products.find((product) => product._id === id);

/** Ventas de la tienda: pedidos pagados o entregados, incluidos los importados (PRD, «Fuentes de datos»). */
export const soldOrders = (range) =>
  db.orders.filter((order) => SOLD_STATES.has(order.estado_flujo) && isWithin(order.fecha_pago, range));

/** Estilo, colección y tipo de un ítem: de su prenda o, si es una venta importada, del propio ítem. */
export function itemTaxonomy(item) {
  const product = findProduct(item.product_id);
  return product
    ? { estilo: product.estilo, coleccion: product.coleccion, tipo: product.tipo }
    : { estilo: item.estilo, coleccion: item.coleccion, tipo: item.tipo };
}

export const matchesFilters = (taxonomy, filters) =>
  Object.entries(filters).every(([key, value]) => !value || taxonomy[key] === value);

export function customerSegment(purchases, now = new Date()) {
  if (!purchases.length) return 'nuevo';
  const lastPurchase = Math.max(...purchases.map((order) => new Date(order.fecha_pago).getTime()));
  const idleDays = (now.getTime() - lastPurchase) / DAY_MS;
  if (idleDays > INACTIVE_DAYS) return 'inactivo';
  if (idleDays > AT_RISK_DAYS) return 'en_riesgo';
  return purchases.length > 1 ? 'recurrente' : 'nuevo';
}

export const customerPurchases = (customerId) => soldOrders({}).filter((order) => order.cliente_id === customerId);
