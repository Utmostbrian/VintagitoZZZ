import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { db } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { requireRole } from '../auth';

/**
 * KPI del dashboard (RF-27, TRD 4 «GET /api/admin/dashboard») con las reglas de reportes del PRD
 * (las mismas de Finanzas). Las fechas son instantes ISO; el periodo es [desde, hasta).
 */
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
const SOLD_STATES = new Set(['pagado', 'entregado']);
// Umbral propuesto en el PRD («Antigüedad del inventario»); en el Core API sale de su configuración.
const AGING_THRESHOLD_DAYS = 60;

const time = (iso) => (iso ? new Date(iso).getTime() : null);
const inRange = (iso, { from, to }) => time(iso) !== null && time(iso) >= from && time(iso) < to;

const soldItems = (range) =>
  db.orders.filter((order) => SOLD_STATES.has(order.estado_flujo) && inRange(order.fecha_pago, range)).flatMap((order) => order.items);

const sumBy = (items, amount) => items.reduce((total, item) => total + amount(item), 0);

function profit(range) {
  const items = soldItems(range);
  const withCost = items.filter((item) => item.costo_unitario !== null && item.costo_unitario !== undefined);
  return { valor: sumBy(withCost, (item) => item.precio_unitario - item.costo_unitario), sinCosto: items.length - withCost.length };
}

// Solo se conoce la reserva vigente: cuenta desde que se creó el pedido que la tiene.
function reservedSince(product) {
  if (effectiveStock(product) !== 'reservada') return null;
  return time(db.orders.find((order) => order._id === product.reservado_orden)?.createdAt) ?? 0;
}

function isAvailableAt(product, instant) {
  const publishedAt = time(product.fecha_publicacion);
  const soldAt = time(product.fecha_venta);
  const reservedAt = reservedSince(product);
  return (
    product.estado_publicacion === 'publicada' &&
    publishedAt !== null &&
    publishedAt <= instant &&
    (soldAt === null || soldAt > instant) &&
    (reservedAt === null || reservedAt > instant)
  );
}

const availableAt = (instant) => db.products.filter((product) => isAvailableAt(product, instant));

const agedAt = (instant) =>
  availableAt(instant).filter((product) => instant - time(product.fecha_publicacion) > AGING_THRESHOLD_DAYS * DAY_MS).length;

const pendingOrdersAt = (instant) =>
  db.orders.filter((order) => order.estado_flujo === 'pendiente' && time(order.createdAt) <= instant).length;

/** Vendidas en el periodo / prendas publicadas que seguían en stock al empezar o entraron durante él, × 100. */
function sellThrough(range) {
  const soldCount = soldItems(range).length;
  const stocked = db.products.filter(
    (product) => time(product.fecha_publicacion) < range.to && (time(product.fecha_venta) === null || time(product.fecha_venta) >= range.from),
  ).length;
  return stocked ? Math.round((soldCount / stocked) * 1000) / 10 : 0;
}

function weeklySales(range) {
  const weeks = [];
  for (let from = range.from; from < range.to; from += WEEK_MS) {
    const week = { from, to: Math.min(from + WEEK_MS, range.to) };
    weeks.push({ desde: new Date(week.from).toISOString(), hasta: new Date(week.to).toISOString(), monto: sumBy(soldItems(week), (item) => item.precio_unitario) });
  }
  return weeks;
}

function inventoryDistribution() {
  const counts = { disponibles: 0, reservadas: 0, vendidas: 0 };
  const keyByStock = { disponible: 'disponibles', reservada: 'reservadas', vendida: 'vendidas' };
  db.products.forEach((product) => {
    counts[keyByStock[effectiveStock(product)]] += 1;
  });
  return { ...counts, total: db.products.length };
}

function dashboardSummary(range) {
  const previous = { from: range.from - (range.to - range.from), to: range.from };
  const currentProfit = profit(range);
  return {
    periodo: { desde: new Date(range.from).toISOString(), hasta: new Date(range.to).toISOString() },
    periodo_anterior: { desde: new Date(previous.from).toISOString(), hasta: new Date(previous.to).toISOString() },
    kpis: {
      ventas: { valor: sumBy(soldItems(range), (item) => item.precio_unitario), anterior: sumBy(soldItems(previous), (item) => item.precio_unitario) },
      ganancia: { valor: currentProfit.valor, anterior: profit(previous).valor, prendas_sin_costo: currentProfit.sinCosto },
      pedidos_pendientes: { valor: pendingOrdersAt(range.to), anterior: pendingOrdersAt(previous.to) },
      prendas_disponibles: { valor: availableAt(range.to).length, anterior: availableAt(previous.to).length },
      sell_through: { valor: sellThrough(range), anterior: sellThrough(previous) },
      prendas_antiguas: { valor: agedAt(range.to), anterior: agedAt(previous.to), umbral_dias: AGING_THRESHOLD_DAYS },
    },
    ventas_semanales: weeklySales(range),
    inventario: inventoryDistribution(),
  };
}

function parseRange(url) {
  const from = Date.parse(url.searchParams.get('desde'));
  const to = Date.parse(url.searchParams.get('hasta'));
  return Number.isNaN(from) || Number.isNaN(to) || from >= to ? null : { from, to };
}

export const dashboardHandlers = [
  http.get(apiPath('/api/admin/dashboard'), ({ request }) => {
    const denied = requireRole([ROLES.admin]);
    if (denied) return denied;
    const range = parseRange(new URL(request.url));
    if (!range) return errorResponse(422, 'DATOS_INVALIDOS', 'El periodo no es válido', { campos: ['desde', 'hasta'] });
    return HttpResponse.json(dashboardSummary(range));
  }),
];
