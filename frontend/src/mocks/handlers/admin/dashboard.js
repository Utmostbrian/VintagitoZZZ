import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { db, SOLD_STATES } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { requireRole } from '../auth';

/**
 * KPI del dashboard (RF-27, TRD 4 «GET /api/admin/dashboard») con las reglas de reportes del PRD
 * (las mismas de Finanzas). Las fechas son instantes ISO; el periodo es [desde, hasta).
 */
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

const time = (iso) => (iso ? new Date(iso).getTime() : null);
const toIso = (instant) => new Date(instant).toISOString();

function inRange(iso, { from, to }) {
  const instant = time(iso);
  return instant !== null && instant >= from && instant < to;
}

const salesAmount = (range) =>
  db.orders
    .filter((order) => SOLD_STATES.has(order.estado_flujo) && inRange(order.fecha_pago, range))
    .reduce((total, order) => total + order.total, 0);

function weeklySales(range) {
  const weeks = [];
  for (let from = range.from; from < range.to; from += WEEK_MS) {
    const week = { from, to: Math.min(from + WEEK_MS, range.to) };
    weeks.push({ desde: toIso(week.from), hasta: toIso(week.to), monto: salesAmount(week) });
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

/** Los tres KPI del wireframe «Inicio» a partir de las ventas semanales del periodo. */
export function salesKpis(weeks) {
  const ventasTotales = weeks.reduce((total, week) => total + week.monto, 0);
  const mejorPeriodo = weeks.reduce((best, week) => (week.monto > best.monto ? week : best));
  return {
    ventas_totales: { valor: ventasTotales },
    promedio_periodo: { valor: ventasTotales / weeks.length, cantidad: weeks.length },
    mejor_periodo: {
      valor: mejorPeriodo.monto,
      desde: mejorPeriodo.desde,
      hasta: mejorPeriodo.hasta,
      porcentaje: ventasTotales ? Math.round((mejorPeriodo.monto / ventasTotales) * 1000) / 10 : 0,
    },
  };
}

function dashboardSummary(range) {
  const ventasSemanales = weeklySales(range);
  return {
    periodo: { desde: toIso(range.from), hasta: toIso(range.to) },
    kpis: salesKpis(ventasSemanales),
    ventas_semanales: ventasSemanales,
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
