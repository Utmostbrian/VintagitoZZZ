import { Order, Product, SOLD_ORDER_STATES } from '@vintagitozzz/database';
import config from '../config/env.js';
import { median } from '../utils/median.js';
import { DAY_MS, WEEK_MS } from '../utils/time.js';

// Semanas ISO en UTC: el servicio de IA espera el lunes de cada semana (contrato de POST /forecast).
const weekStart = (dateExpression) => ({ $dateTrunc: { date: dateExpression, unit: 'week', startOfWeek: 'monday' } });
const ISO_MONDAY_OFFSET_DAYS = 6;

function mondayOf(date) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const daysSinceMonday = (day.getUTCDay() + ISO_MONDAY_OFFSET_DAYS) % 7;
  return new Date(day.getTime() - daysSinceMonday * DAY_MS);
}

const comboKey = (estiloId, tipoId) => `${estiloId}|${tipoId}`;
const isoDay = (date) => date.toISOString().slice(0, 10);

function weeklySales(window) {
  return Order.aggregate([
    { $match: { estado_flujo: { $in: SOLD_ORDER_STATES }, fecha_pago: { $gte: window.start, $lt: window.end } } },
    { $project: { 'fecha_pago': 1, 'items.product_id': 1, 'items.sku': 1 } },
    { $unwind: '$items' },
    { $set: { item_sku: { $toUpper: '$items.sku' } } },
    // Las ventas importadas por CSV no tienen product_id: se enlazan por SKU.
    {
      $lookup: {
        from: Product.collection.name, localField: 'items.product_id', foreignField: '_id', as: 'by_id',
        pipeline: [{ $project: { estilo_id: 1, tipo_id: 1, fecha_publicacion: 1 } }],
      },
    },
    {
      $lookup: {
        from: Product.collection.name, localField: 'item_sku', foreignField: 'sku', as: 'by_sku',
        pipeline: [{ $project: { estilo_id: 1, tipo_id: 1, fecha_publicacion: 1 } }],
      },
    },
    { $set: { product: { $first: { $concatArrays: ['$by_id', '$by_sku'] } } } },
    { $match: { product: { $ne: null } } },
    {
      $group: {
        _id: { semana: weekStart('$fecha_pago'), estilo_id: '$product.estilo_id', tipo_id: '$product.tipo_id' },
        vendidas: { $sum: 1 },
        dias_hasta_venta: {
          $push: { $dateDiff: { startDate: '$product.fecha_publicacion', endDate: '$fecha_pago', unit: 'day' } },
        },
      },
    },
  ]);
}

function stockByWeek(window) {
  return Product.aggregate([
    {
      $match: {
        fecha_publicacion: { $ne: null, $lt: window.end },
        $or: [{ fecha_venta: null }, { fecha_venta: { $gte: window.start } }],
      },
    },
    {
      $group: {
        _id: {
          estilo_id: '$estilo_id',
          tipo_id: '$tipo_id',
          publicada: weekStart('$fecha_publicacion'),
          vendida: { $cond: [{ $eq: [{ $ifNull: ['$fecha_venta', null] }, null] }, null, weekStart('$fecha_venta')] },
        },
        precios: { $push: '$precio' },
      },
    },
  ]);
}

function firstDataWeek(window, sales, stock) {
  const weeks = [...sales.map(({ _id }) => _id.semana), ...stock.map(({ _id }) => _id.publicada)];
  const earliest = Math.min(...weeks.map(Number));
  return new Date(Math.max(earliest, window.start.getTime()));
}

function stockRow(stockGroups, week) {
  const weekEnd = week.getTime() + WEEK_MS;
  const inStock = stockGroups.filter(({ _id }) => _id.publicada < weekEnd && (!_id.vendida || _id.vendida >= week));
  const countWhere = (predicate) => inStock.filter(predicate).reduce((total, { precios }) => total + precios.length, 0);
  return {
    disponibles_inicio: countWhere(({ _id }) => _id.publicada < week),
    publicadas: countWhere(({ _id }) => Number(_id.publicada) === week.getTime()),
    precio_mediano: median(inStock.flatMap(({ precios }) => precios)),
  };
}

function groupByCombo(groups) {
  const byCombo = new Map();
  for (const group of groups) {
    const key = comboKey(group._id.estilo_id, group._id.tipo_id);
    byCombo.set(key, [...(byCombo.get(key) ?? []), group]);
  }
  return byCombo;
}

/**
 * Dataset semanal de entrenamiento (TRD §4.4): una fila por semana completa, estilo y tipo de prenda, con
 * semanas sin movimiento en cero para que el servicio de IA calcule los rezagos sobre una serie continua.
 */
export async function buildForecastDataset(now = new Date()) {
  const end = mondayOf(now);
  const window = { start: new Date(end.getTime() - config.FORECAST_HISTORY_WEEKS * WEEK_MS), end };
  const [sales, stock] = await Promise.all([weeklySales(window), stockByWeek(window)]);
  if (!sales.length && !stock.length) return [];

  const salesByWeek = new Map(sales.map((group) => [
    `${comboKey(group._id.estilo_id, group._id.tipo_id)}|${isoDay(group._id.semana)}`, group,
  ]));
  const stockByCombo = groupByCombo(stock);
  const combos = new Set([...groupByCombo(sales).keys(), ...stockByCombo.keys()]);
  const rows = [];
  for (let week = firstDataWeek(window, sales, stock); week < end; week = new Date(week.getTime() + WEEK_MS)) {
    for (const combo of [...combos].sort()) {
      const [estiloId, tipoId] = combo.split('|');
      const sale = salesByWeek.get(`${combo}|${isoDay(week)}`);
      rows.push({
        semana: isoDay(week),
        estilo_id: estiloId,
        tipo_id: tipoId,
        vendidas: sale?.vendidas ?? 0,
        ...stockRow(stockByCombo.get(combo) ?? [], week),
        dias_hasta_venta_mediana: median((sale?.dias_hasta_venta ?? []).filter((days) => days !== null)),
        mes: week.getUTCMonth() + 1,
      });
    }
  }
  return rows;
}
