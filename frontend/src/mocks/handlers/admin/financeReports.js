import { http, HttpResponse } from 'msw';
import { db } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { csvResponse } from './financeCsv';
import {
  DAY_MS,
  customerPurchases,
  customerSegment,
  isWithin,
  itemTaxonomy,
  matchesFilters,
  readRange,
  requireAdmin,
  soldOrders,
  toDay,
} from './financeShared';

const WEEK_DAYS = 7;
// Rangos de antigüedad y umbral de revisión del PRD (RF-21, «Antigüedad»).
const AGE_BUCKETS = [
  { clave: '0-30', etiqueta: '0 a 30 días', max: 30 },
  { clave: '31-60', etiqueta: '31 a 60 días', max: 60 },
  { clave: '61-90', etiqueta: '61 a 90 días', max: 90 },
  { clave: '90+', etiqueta: 'Más de 90 días', max: Infinity },
];
const REVIEW_AGE_DAYS = 60;

const column = (clave, etiqueta, formato = 'texto') => ({ clave, etiqueta, formato });
const summary = (clave, etiqueta, valor, formato = 'numero') => ({ clave, etiqueta, valor, formato });
const sum = (values) => values.reduce((total, value) => total + value, 0);
const daysBetween = (start, end) => Math.floor((new Date(end) - new Date(start)) / DAY_MS);
const styleName = (slug) => db.styles.find((style) => style.slug === slug)?.nombre ?? slug;

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function groupBy(items, keyOf) {
  return items.reduce((groups, item) => {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
    return groups;
  }, new Map());
}

const soldItems = ({ range, filters }) =>
  soldOrders(range).flatMap((order) =>
    order.items.filter((item) => matchesFilters(itemTaxonomy(item), filters)).map((item) => ({ order, item })),
  );

const filteredProducts = (filters) =>
  db.products.filter((product) => matchesFilters({ estilo: product.estilo, coleccion: product.coleccion, tipo: product.tipo }, filters));

function expenses(range) {
  return db.documents.filter((document) => document.monto > 0 && isWithin(document.fecha_documento, range));
}

function previousRange({ from, to }) {
  const length = to - from + 1;
  return { from: new Date(from.getTime() - length), to: new Date(from.getTime() - 1) };
}

function financeTotals(range) {
  const orders = soldOrders(range);
  const income = sum(orders.map((order) => order.total));
  const spent = sum(expenses(range).map((document) => document.monto));
  return { ingresos: income, gastos: spent, ganancia_neta: income - spent, pedidos: orders.length };
}

function weeklySeries({ from, to }) {
  const weeks = [];
  for (let start = from.getTime(); start <= to.getTime(); start += WEEK_DAYS * DAY_MS) {
    const week = { from: new Date(start), to: new Date(Math.min(start + WEEK_DAYS * DAY_MS - 1, to.getTime())) };
    weeks.push({
      desde: toDay(week.from),
      hasta: toDay(week.to),
      ingresos: sum(soldOrders(week).map((order) => order.total)),
      gastos: sum(expenses(week).map((document) => document.monto)),
    });
  }
  return weeks;
}

/** Resumen financiero de P-11: ingresos (ventas), gastos (documentos con monto) y movimientos. */
function financeReport({ range }) {
  if (!range.from || !range.to) return { error: errorResponse(422, 'DATOS_INVALIDOS', 'Indica desde y hasta') };
  const current = financeTotals(range);
  const previous = financeTotals(previousRange(range));
  const kpis = Object.fromEntries(Object.keys(current).map((key) => [key, { valor: current[key], anterior: previous[key] }]));
  const byCategory = groupBy(expenses(range), (document) => document.categoria);
  const movements = [
    ...soldOrders(range).map((order) => ({ fecha: toDay(order.fecha_pago), tipo: 'Ingreso', concepto: `Pedido ${order.codigo_orden}`, categoria: order.origen, monto: order.total })),
    ...expenses(range).map((document) => ({ fecha: toDay(document.fecha_documento), tipo: 'Gasto', concepto: document.notas ?? document.nombre_original, categoria: document.categoria, monto: document.monto })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return {
    titulo: 'Finanzas',
    kpis,
    serie: weeklySeries(range),
    gastos_por_categoria: [...byCategory]
      .map(([categoria, documents]) => ({ categoria, monto: sum(documents.map((document) => document.monto)) }))
      .sort((a, b) => b.monto - a.monto),
    columnas: [column('fecha', 'Fecha', 'fecha'), column('tipo', 'Tipo'), column('concepto', 'Concepto'), column('categoria', 'Categoría'), column('monto', 'Monto', 'moneda')],
    filas: movements,
    resumen: [
      summary('ingresos', 'Ingresos', current.ingresos, 'moneda'),
      summary('gastos', 'Gastos', current.gastos, 'moneda'),
      summary('ganancia_neta', 'Ganancia neta', current.ganancia_neta, 'moneda'),
      summary('pedidos', 'Pedidos', current.pedidos),
    ],
  };
}

const PERIOD_KEYS = {
  dia: (date) => toDay(date),
  semana: (date) => toDay(new Date(new Date(date).getTime() - ((new Date(date).getUTCDay() + 6) % 7) * DAY_MS)),
  mes: (date) => toDay(date).slice(0, 7),
};

/** Ventas por día, semana (inicio lunes) o mes; separa lo vendido en la web de lo importado (RF-22). */
function salesReport(context) {
  const keyOf = PERIOD_KEYS[context.url.searchParams.get('agrupar')] ?? PERIOD_KEYS.semana;
  const sales = soldItems(context);
  const totalBy = (entries, origin) =>
    sum(entries.filter(({ order }) => !origin || order.origen === origin).map(({ item }) => item.precio_unitario));
  const rows = [...groupBy(sales, ({ order }) => keyOf(order.fecha_pago))]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([periodo, entries]) => ({
      periodo,
      pedidos: new Set(entries.map(({ order }) => order._id)).size,
      web: totalBy(entries, 'web'),
      importado: totalBy(entries, 'importado'),
      total: totalBy(entries),
    }));
  return {
    titulo: 'Ventas',
    columnas: [column('periodo', 'Período'), column('pedidos', 'Pedidos', 'numero'), column('web', 'Web', 'moneda'), column('importado', 'Importado', 'moneda'), column('total', 'Total', 'moneda')],
    filas: rows,
    resumen: [
      summary('total', 'Total vendido', totalBy(sales), 'moneda'),
      summary('web', 'Vendido en la web', totalBy(sales, 'web'), 'moneda'),
      summary('importado', 'Ventas importadas', totalBy(sales, 'importado'), 'moneda'),
      summary('pedidos', 'Pedidos', new Set(sales.map(({ order }) => order._id)).size),
    ],
  };
}

/** Ganancia = precio − costo; las prendas sin costo se excluyen y se informan (PRD, RF-21). */
function profitReport(context) {
  const sales = soldItems(context);
  const costed = sales.filter(({ item }) => item.costo_unitario !== null && item.costo_unitario !== undefined);
  const rows = costed.map(({ order, item }) => ({
    fecha: toDay(order.fecha_pago),
    prenda: item.titulo,
    precio: item.precio_unitario,
    costo: item.costo_unitario,
    ganancia: item.precio_unitario - item.costo_unitario,
  }));
  return {
    titulo: 'Ganancia',
    columnas: [column('fecha', 'Fecha', 'fecha'), column('prenda', 'Prenda'), column('precio', 'Precio', 'moneda'), column('costo', 'Costo', 'moneda'), column('ganancia', 'Ganancia', 'moneda')],
    filas: rows,
    resumen: [
      summary('ganancia', 'Ganancia', sum(rows.map((row) => row.ganancia)), 'moneda'),
      summary('excluidas', 'Prendas sin costo (excluidas)', sales.length - costed.length),
    ],
  };
}

function inventoryReport({ filters }) {
  const products = filteredProducts(filters);
  const countBy = (items, state) => items.filter((product) => effectiveStock(product) === state).length;
  const rows = [...groupBy(products, (product) => product.estilo)].map(([estilo, items]) => ({
    estilo: styleName(estilo),
    disponible: countBy(items, 'disponible'),
    reservada: countBy(items, 'reservada'),
    vendida: countBy(items, 'vendida'),
    total: items.length,
  }));
  return {
    titulo: 'Inventario',
    columnas: [column('estilo', 'Estilo'), column('disponible', 'Disponibles', 'numero'), column('reservada', 'Reservadas', 'numero'), column('vendida', 'Vendidas', 'numero'), column('total', 'Total', 'numero')],
    filas: rows,
    resumen: [
      summary('disponible', 'Disponibles', countBy(products, 'disponible')),
      summary('vendida', 'Vendidas', countBy(products, 'vendida')),
      summary('total', 'Prendas', products.length),
    ],
  };
}

/** Sell-through = vendidas en el período ÷ publicadas hasta el fin del período × 100, por colección. */
function sellThroughReport({ range, filters }) {
  const published = filteredProducts(filters).filter((product) => !range.to || new Date(product.fecha_publicacion) <= range.to);
  const soldCount = (items) => items.filter((product) => isWithin(product.fecha_venta, range)).length;
  const percent = (items) => (items.length ? Math.round((soldCount(items) / items.length) * 100) : 0);
  const rows = [...groupBy(published, (product) => product.coleccion)].map(([coleccion, items]) => ({
    coleccion: db.collections.find((collection) => collection.slug === coleccion)?.nombre ?? coleccion,
    publicadas: items.length,
    vendidas: soldCount(items),
    porcentaje: percent(items),
  }));
  return {
    titulo: 'Sell-through',
    columnas: [column('coleccion', 'Colección'), column('publicadas', 'Publicadas', 'numero'), column('vendidas', 'Vendidas', 'numero'), column('porcentaje', 'Sell-through', 'porcentaje')],
    filas: rows,
    resumen: [summary('porcentaje', 'Sell-through total', percent(published), 'porcentaje')],
  };
}

function daysToSaleReport({ range, filters }) {
  const sold = filteredProducts(filters).filter((product) => isWithin(product.fecha_venta, range));
  const daysOf = (items) => items.map((product) => daysBetween(product.fecha_publicacion, product.fecha_venta));
  const rows = [...groupBy(sold, (product) => product.estilo)].map(([estilo, items]) => ({
    estilo: styleName(estilo),
    vendidas: items.length,
    mediana: median(daysOf(items)),
  }));
  return {
    titulo: 'Días hasta la venta',
    columnas: [column('estilo', 'Estilo'), column('vendidas', 'Vendidas', 'numero'), column('mediana', 'Mediana de días', 'numero')],
    filas: rows,
    resumen: [summary('mediana', 'Mediana de días', median(daysOf(sold)))],
  };
}

/** Prendas disponibles por rango de antigüedad; las de más de 60 días quedan para revisar. */
function ageReport({ filters, now }) {
  const available = filteredProducts(filters).filter((product) => product.estado_publicacion === 'publicada' && effectiveStock(product) === 'disponible');
  const rows = available
    .map((product) => {
      const dias = daysBetween(product.fecha_publicacion, now);
      return { sku: product.sku, prenda: product.titulo, dias, rango: AGE_BUCKETS.find((bucket) => dias <= bucket.max).etiqueta };
    })
    .sort((a, b) => b.dias - a.dias);
  return {
    titulo: 'Antigüedad del inventario',
    columnas: [column('sku', 'SKU'), column('prenda', 'Prenda'), column('dias', 'Días publicada', 'numero'), column('rango', 'Rango')],
    filas: rows,
    resumen: [
      ...AGE_BUCKETS.map((bucket) => summary(bucket.clave, bucket.etiqueta, rows.filter((row) => row.rango === bucket.etiqueta).length)),
      summary('revisar', `Para revisar (más de ${REVIEW_AGE_DAYS} días)`, rows.filter((row) => row.dias > REVIEW_AGE_DAYS).length),
    ],
  };
}

function segmentsReport() {
  const counts = groupBy(db.customers, (customer) => customerSegment(customerPurchases(customer._id)));
  const rows = [...counts].map(([segmento, customers]) => ({ segmento, clientes: customers.length }));
  return {
    titulo: 'Segmentos de clientes',
    columnas: [column('segmento', 'Segmento'), column('clientes', 'Clientes', 'numero')],
    filas: rows,
    resumen: [summary('clientes', 'Clientes', db.customers.length)],
  };
}

const REPORTS = {
  finanzas: financeReport,
  ventas: salesReport,
  ganancia: profitReport,
  inventario: inventoryReport,
  sell_through: sellThroughReport,
  dias_hasta_venta: daysToSaleReport,
  antiguedad: ageReport,
  segmentos: segmentsReport,
};

export const financeReportHandlers = [
  http.get(apiPath('/api/admin/reportes/:type'), ({ params, request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const build = Object.hasOwn(REPORTS, params.type) ? REPORTS[params.type] : null;
    if (!build) return errorResponse(404, 'REPORTE_NO_ENCONTRADO', 'El reporte no existe');
    const url = new URL(request.url);
    const filters = Object.fromEntries(['estilo', 'coleccion', 'tipo'].map((key) => [key, url.searchParams.get(key)]));
    const { error, ...report } = build({ url, range: readRange(url), filters, now: new Date() });
    if (error) return error;
    if (url.searchParams.get('formato') === 'csv') {
      const period = [url.searchParams.get('desde'), url.searchParams.get('hasta')].filter(Boolean).join('_');
      return csvResponse(`${params.type}${period ? `-${period}` : ''}.csv`, report.columnas, report.filas);
    }
    return HttpResponse.json({ tipo: params.type, ...report });
  }),
];
