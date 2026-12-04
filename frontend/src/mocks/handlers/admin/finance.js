import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { DAY_MS, WEEK_DAYS, WEEK_MS } from '@/lib/time';
import { grossProfit } from '@vintagitozzz/database/gross-profit';
import { SOLD_STATES, db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { requireRole } from '../auth';
import { csvResponse } from './financeCsv';

const sum = (values) => values.reduce((total, value) => total + value, 0);
const toDay = (date) => new Date(date).toISOString().slice(0, 10);
const parseDay = (value, endOfDay) => (value ? new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`) : null);
const column = (clave, etiqueta, formato = 'texto') => ({ clave, etiqueta, formato });
const summary = (clave, etiqueta, valor, formato = 'numero') => ({ clave, etiqueta, valor, formato });

/** Lee `desde` y `hasta` (YYYY-MM-DD, ambos incluidos) de la URL de la petición. */
const readRange = (url) => ({ from: parseDay(url.searchParams.get('desde'), false), to: parseDay(url.searchParams.get('hasta'), true) });

const isWithin = (value, { from, to }) => Boolean(value) && new Date(value) >= from && new Date(value) <= to;

/** Ventas de la tienda: pedidos pagados o entregados (PRD, «Fuentes de datos»). */
const soldOrders = (range) => db.orders.filter((order) => SOLD_STATES.has(order.estado_flujo) && isWithin(order.fecha_pago, range));

/** Gastos del negocio: los documentos con monto (RF-20). */
const expenses = (range) => db.documents.filter((document) => document.monto > 0 && isWithin(document.fecha_documento, range));

function previousRange({ from, to }) {
  const length = to - from + 1;
  return { from: new Date(from.getTime() - length), to: new Date(from.getTime() - 1) };
}

function totals(range) {
  const orders = soldOrders(range);
  const income = sum(orders.map((order) => order.total));
  const spent = sum(expenses(range).map((document) => document.monto));
  return { ingresos: income, gastos: spent, ganancia_neta: income - spent, pedidos: orders.length };
}

/** Semanas completas desde `desde`; la última absorbe los días sobrantes (el gráfico del wireframe muestra 4 en 30 días). */
function weeklySeries({ from, to }) {
  const days = Math.round((to - from) / DAY_MS);
  const weekCount = Math.max(1, Math.floor(days / WEEK_DAYS));
  return Array.from({ length: weekCount }, (_, index) => {
    const week = {
      from: new Date(from.getTime() + index * WEEK_MS),
      to: index === weekCount - 1 ? to : new Date(from.getTime() + (index + 1) * WEEK_MS - 1),
    };
    const { ingresos, gastos } = totals(week);
    return { desde: toDay(week.from), hasta: toDay(week.to), ingresos, gastos };
  });
}

function expensesByCategory(range) {
  const amounts = new Map();
  expenses(range).forEach(({ categoria, monto }) => amounts.set(categoria, (amounts.get(categoria) ?? 0) + monto));
  return [...amounts].map(([categoria, monto]) => ({ categoria, monto })).sort((a, b) => b.monto - a.monto);
}

function movements(range) {
  const income = soldOrders(range).map((order) => ({
    fecha: toDay(order.fecha_pago),
    tipo: 'Ingreso',
    concepto: `Pedido ${order.codigo_orden}`,
    categoria: order.origen,
    monto: order.total,
  }));
  const spending = expenses(range).map((document) => ({
    fecha: toDay(document.fecha_documento),
    tipo: 'Gasto',
    concepto: document.notas ?? document.nombre_original,
    categoria: document.categoria,
    monto: document.monto,
  }));
  return [...income, ...spending].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Una fila por prenda vendida en el período, como `detalle_prendas` del Core API (TRD §5). */
function soldItems(range) {
  return soldOrders(range)
    .flatMap((order) => order.items.map((item) => ({
      fecha: toDay(order.fecha_pago),
      pedido: order.codigo_orden,
      prenda: item.titulo,
      sku: item.sku,
      precio_venta: item.precio_unitario,
      precio_compra: item.costo_unitario ?? null,
      ganancia_bruta: grossProfit(item.precio_unitario, item.costo_unitario),
    })))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Reporte «finanzas» del Core API (RF-21): KPIs contra el período anterior, serie semanal, gastos y movimientos. */
function financeReport(range) {
  const current = totals(range);
  const previous = totals(previousRange(range));
  return {
    titulo: 'Finanzas',
    kpis: Object.fromEntries(Object.keys(current).map((key) => [key, { valor: current[key], anterior: previous[key] }])),
    serie: weeklySeries(range),
    gastos_por_categoria: expensesByCategory(range),
    columnas: [column('fecha', 'Fecha', 'fecha'), column('tipo', 'Tipo'), column('concepto', 'Concepto'), column('categoria', 'Categoría'), column('monto', 'Monto', 'moneda')],
    filas: movements(range),
    detalle_prendas: {
      titulo: 'Prendas vendidas',
      columnas: [
        column('fecha', 'Fecha', 'fecha'),
        column('pedido', 'Pedido'),
        column('prenda', 'Prenda'),
        column('sku', 'SKU'),
        column('precio_venta', 'Precio de venta', 'moneda'),
        column('precio_compra', 'Precio de compra', 'moneda'),
        column('ganancia_bruta', 'Ganancia bruta', 'moneda'),
      ],
      filas: soldItems(range),
    },
    resumen: [
      summary('ingresos', 'Ingresos', current.ingresos, 'moneda'),
      summary('gastos', 'Gastos', current.gastos, 'moneda'),
      summary('ganancia_neta', 'Ganancia neta', current.ganancia_neta, 'moneda'),
      summary('pedidos', 'Pedidos', current.pedidos),
    ],
  };
}

/** Handlers del mock para Finanzas (P-11): solo el reporte que dibuja el wireframe SUPER_ADMIN 05. */
export const financeHandlers = [
  http.get(apiPath('/api/admin/reportes/:type'), ({ params, request }) => {
    const denied = requireRole([ROLES.admin]);
    if (denied) return denied;
    if (params.type !== 'finanzas') return errorResponse(404, 'REPORTE_NO_ENCONTRADO', 'El reporte no existe');
    const url = new URL(request.url);
    const range = readRange(url);
    if (!range.from || !range.to) return errorResponse(422, 'DATOS_INVALIDOS', 'Indica desde y hasta');
    const report = financeReport(range);
    if (url.searchParams.get('formato') === 'csv') {
      return csvResponse(`finanzas-${url.searchParams.get('desde')}_${url.searchParams.get('hasta')}.csv`, report);
    }
    return HttpResponse.json({ tipo: params.type, ...report });
  }),
];
