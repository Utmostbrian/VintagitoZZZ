import {
  CUSTOMER_SEGMENTS, INVENTORY_REVIEW_AFTER_DAYS, MAX_TAXONOMY_NAME_LENGTH, ORDER_STATES, Order, Product, grossProfit,
} from '@vintagitozzz/database';
import { z } from 'zod';
import PrediccionService from '../PrediccionService.js';
import { PRODUCT_DIMENSIONS, taxonomyMatch } from '../productTaxonomy.js';
import ReporteService from '../ReporteService.js';
import { DAY_MS, isoDay } from '../../utils/time.js';

// Tope de prendas que se listan junto a un conteo: alcanza para nombrarlas en el chat sin exceder el contexto del LLM.
export const MAX_ASSISTANT_LIST_ROWS = 25;

const today = () => isoDay(new Date());
const column = (etiqueta, formato = 'texto') => ({ etiqueta, formato });

const dateRangeShape = { desde: z.iso.date().optional(), hasta: z.iso.date().optional() };
const dateRangeParams = z.strictObject(dateRangeShape);

// El plan nombra estilos, colecciones y tipos; AsistenteService los traduce a ids antes de ejecutar la consulta.
const taxonomyName = z.string().trim().min(1).max(MAX_TAXONOMY_NAME_LENGTH).optional();
const taxonomyShape = (...dimensions) => Object.fromEntries(dimensions.map((dimension) => [dimension, taxonomyName]));
const styleTypeParams = z.strictObject(taxonomyShape('estilo', 'tipo'));
const rankingParams = z.strictObject({
  dimension: z.enum(Object.keys(PRODUCT_DIMENSIONS)).default('estilo'),
  ...dateRangeShape,
});

const snapshotPeriod = () => ({ desde: null, hasta: today() });
const rangePeriod = ({ desde, hasta }) => ({ desde: desde ?? null, hasta: hasta ?? today() });

function currentMonthPeriod() {
  const now = new Date();
  return { desde: isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))), hasta: isoDay(now) };
}

const kpiPeriod = (params) => (params.desde || params.hasta ? rangePeriod(params) : currentMonthPeriod());

// ReporteService compara instantes: el día `hasta` se incluye completo.
const reportFilters = ({ desde, hasta, ...filters }) => ({
  ...filters,
  ...(desde && { desde: `${desde}T00:00:00.000Z` }),
  ...(hasta && { hasta: `${hasta}T23:59:59.999Z` }),
});

function withinRange(dateField, range) {
  const { desde, hasta } = reportFilters(range);
  if (!desde && !hasta) return {};
  return { [dateField]: { ...(desde && { $gte: new Date(desde) }), ...(hasta && { $lte: new Date(hasta) }) } };
}

const rankedReport = (report, valueKey) => async (params) => {
  const rows = await ReporteService.generar(report, reportFilters(params));
  return rows.map((row) => [row[`${params.dimension}_nombre`], row[valueKey]]);
};

async function topSellers({ dimension, ...range }) {
  const { field, model, emptyLabel } = PRODUCT_DIMENSIONS[dimension];
  const groups = await Product.aggregate([
    { $match: { estado_stock: 'vendida', ...withinRange('fecha_venta', range) } },
    { $group: { _id: `$${field}`, vendidas: { $sum: 1 } } },
    {
      $lookup: {
        from: model.collection.name, localField: '_id', foreignField: '_id', as: 'grupo',
        pipeline: [{ $project: { nombre: 1 } }],
      },
    },
    { $sort: { vendidas: -1, _id: 1 } },
  ]);
  return groups.map(({ grupo, vendidas }) => [grupo[0]?.nombre ?? emptyLabel, vendidas]);
}

async function ordersByState({ estado, ...range }) {
  const [groups, activeReservations] = await Promise.all([
    Order.aggregate([
      { $match: { ...(estado && { estado_flujo: estado }), ...withinRange('createdAt', range) } },
      { $group: { _id: '$estado_flujo', pedidos: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Product.countDocuments({ estado_stock: 'reservada' }),
  ]);
  return [...groups.map(({ _id, pedidos }) => [_id, pedidos]), ['reservas activas', activeReservations]];
}

/** Semana de predicción que contiene `day`; sin día pedido, la primera que todavía no empezó (o la última). */
function forecastWeek(weeks, day) {
  if (day) return weeks.findLast((week) => week <= day);
  return weeks.find((week) => week >= today()) ?? weeks.at(-1);
}

async function demandForecast({ semana, ...filters }) {
  const { predicciones, origen, fecha_entrenamiento: trainedAt } = await PrediccionService.consultar();
  const belongsTo = (group, id) => !id || group?._id.equals(id);
  const requested = predicciones
    .map((prediction) => ({ ...prediction, semana: isoDay(new Date(prediction.semana)) }))
    .filter(({ estilo_id: style, tipo_id: type }) => belongsTo(style, filters.estilo) && belongsTo(type, filters.tipo));
  const week = forecastWeek([...new Set(requested.map((prediction) => prediction.semana))].sort(), semana);
  return requested
    .filter((prediction) => prediction.semana === week)
    .sort((a, b) => b.esperado - a.esperado)
    .map(({ estilo_id: estilo, tipo_id: tipo, esperado, minimo, maximo }) => [
      estilo?.nombre ?? PRODUCT_DIMENSIONS.estilo.emptyLabel,
      tipo?.nombre ?? PRODUCT_DIMENSIONS.tipo.emptyLabel,
      week, esperado, minimo, maximo, origen, isoDay(new Date(trainedAt)),
    ]);
}

const groupName = (group, dimension) => group?.nombre ?? PRODUCT_DIMENSIONS[dimension].emptyLabel;

/**
 * Prendas disponibles detrás del conteo de inventario, para que el asistente nombre cuáles son y no solo cuántas.
 * El asistente es solo del administrador, así que incluye el precio de compra y la ganancia (TRD §5).
 */
async function availableProducts(filters) {
  const match = { estado_stock: 'disponible', ...taxonomyMatch(filters) };
  const [total, products] = await Promise.all([
    Product.countDocuments(match),
    Product.find(
      match,
      { titulo: 1, precio: 1, costo: 1, estilo_id: 1, tipo_id: 1, coleccion_id: 1, estado_publicacion: 1 },
    )
      .sort({ fecha_publicacion: -1, _id: 1 })
      .limit(MAX_ASSISTANT_LIST_ROWS)
      .populate('estilo_id tipo_id coleccion_id', 'nombre')
      .lean(),
  ]);
  return {
    descripcion: 'Prendas disponibles, las más recientes primero',
    columnas: [
      column('Prenda'), column('Estilo'), column('Tipo'), column('Colección'), column('Precio de venta', 'moneda'),
      column('Precio de compra', 'moneda'), column('Ganancia bruta', 'moneda'), column('Publicación'),
    ],
    filas: products.map((product) => [
      product.titulo, groupName(product.estilo_id, 'estilo'), groupName(product.tipo_id, 'tipo'),
      groupName(product.coleccion_id, 'coleccion'), product.precio, product.costo ?? null,
      grossProfit(product.precio, product.costo), product.estado_publicacion,
    ]),
    total,
  };
}

async function kpiSummary(params) {
  const availableProducts = { estado_stock: 'disponible', estado_publicacion: 'publicada' };
  const reviewBefore = new Date(Date.now() - INVENTORY_REVIEW_AFTER_DAYS * DAY_MS);
  const [sales, pendingOrders, available, toReview] = await Promise.all([
    ReporteService.generar('ventas', reportFilters(kpiPeriod(params))),
    Order.countDocuments({ estado_flujo: 'pendiente' }),
    Product.countDocuments(availableProducts),
    Product.countDocuments({ ...availableProducts, fecha_publicacion: { $lt: reviewBefore } }),
  ]);
  const salesAmount = sales.reduce((total, { monto_total: amount }) => total + amount, 0);
  return [[salesAmount, pendingOrders, available, toReview]];
}

/**
 * Catálogo cerrado del asistente (TRD §4.4). `detail`, opcional, agrega las filas que respaldan un conteo.
 * El orden importa: el planificador por palabras clave, que se usa
 * si el servicio de IA no responde, toma la primera consulta cuyo `pattern` coincide con la pregunta.
 */
export const QUERY_CATALOG = Object.freeze([
  {
    consulta: 'prediccion_demanda',
    descripcion: 'Demanda esperada de una semana por estilo y tipo de prenda, de mayor a menor',
    pattern: /predic|demanda|conviene traer|proximas semanas/,
    parametros: z.strictObject({ ...taxonomyShape('estilo', 'tipo'), semana: z.iso.date().optional() }),
    period: snapshotPeriod,
    columnas: [
      column('Estilo'), column('Tipo'), column('Semana'), column('Esperado', 'numero'), column('Mínimo', 'numero'),
      column('Máximo', 'numero'), column('Origen'), column('Entrenado'),
    ],
    run: demandForecast,
    emptyText: 'Todavía no hay una predicción entrenada. Entrénala desde Inventario para ver la demanda esperada.',
  },
  {
    consulta: 'ganancia_periodo',
    descripcion: 'Ganancia y prendas sin costo cargado',
    pattern: /gananc|utilidad|margen/,
    parametros: z.strictObject({ ...dateRangeShape, ...taxonomyShape('estilo', 'tipo') }),
    period: rangePeriod,
    columnas: [column('Ganancia', 'moneda'), column('Prendas sin costo', 'numero')],
    run: async (params) => {
      const { ganancia_neta: profit, prendas_sin_costo: withoutCost } = await ReporteService.generar(
        'ganancia', reportFilters(params),
      );
      return [[profit, withoutCost]];
    },
  },
  {
    consulta: 'sell_through',
    descripcion: 'Porcentaje vendido sobre publicado',
    pattern: /sell.?through|porcentaje vendido/,
    parametros: rankingParams,
    period: rangePeriod,
    columnas: [column('Grupo'), column('Sell-through', 'porcentaje')],
    run: rankedReport('sell_through', 'sell_through_porcentaje'),
  },
  {
    consulta: 'dias_hasta_venta',
    descripcion: 'Mediana de días hasta la venta',
    pattern: /dias.*vend|tarda|demora/,
    parametros: rankingParams,
    period: rangePeriod,
    columnas: [column('Grupo'), column('Mediana de días', 'numero')],
    run: rankedReport('dias_hasta_venta', 'mediana_dias'),
  },
  {
    consulta: 'inventario_antiguedad',
    descripcion: 'Prendas disponibles por antigüedad y lista de revisión',
    pattern: /antig|sin vender|revision/,
    parametros: styleTypeParams,
    period: snapshotPeriod,
    columnas: [column('Tramo'), column('Prendas', 'numero')],
    run: async (filters) => {
      const { tramos, revision_mayor_60: toReview } = await ReporteService.generar('antiguedad', filters);
      const available = tramos.reduce((total, { count }) => total + count, 0);
      return [['Disponibles publicadas', available], ['Más de 60 días (revisar)', toReview.length]];
    },
  },
  {
    consulta: 'mas_vendidos',
    descripcion: 'Estilos, colecciones o tipos de prenda más vendidos',
    pattern: /mas vendid|mejor(es)? vendid|\btop\b/,
    parametros: rankingParams,
    period: rangePeriod,
    columnas: [column('Grupo'), column('Prendas vendidas', 'numero')],
    run: topSellers,
  },
  {
    consulta: 'clientes_segmento',
    descripcion: 'Cantidad de clientes por segmento',
    pattern: /cliente|segmento/,
    parametros: z.strictObject({ segmento: z.enum(CUSTOMER_SEGMENTS).optional() }),
    period: snapshotPeriod,
    columnas: [column('Segmento'), column('Clientes', 'numero')],
    run: async ({ segmento }) => (await ReporteService.generar('segmentos'))
      .filter((row) => !segmento || row.segmento === segmento)
      .map((row) => [row.segmento ?? 'sin_segmento', row.cantidad]),
  },
  {
    consulta: 'pedidos_estado',
    descripcion: 'Pedidos por estado y reservas activas',
    pattern: /pedido|reserva/,
    parametros: z.strictObject({ estado: z.enum(ORDER_STATES).optional(), ...dateRangeShape }),
    period: rangePeriod,
    columnas: [column('Estado'), column('Pedidos', 'numero')],
    run: ordersByState,
  },
  {
    consulta: 'kpi_resumen',
    descripcion: 'Indicadores del dashboard; sin fechas, las ventas son las del mes en curso',
    pattern: /resumen|kpi|indicador/,
    parametros: dateRangeParams,
    period: kpiPeriod,
    columnas: [
      column('Ventas', 'moneda'),
      column('Pedidos pendientes', 'numero'),
      column('Prendas disponibles', 'numero'),
      column('Prendas con más de 60 días', 'numero'),
    ],
    run: kpiSummary,
  },
  {
    consulta: 'ventas_periodo',
    descripcion: 'Monto y cantidad de prendas vendidas',
    pattern: /venta|vendi|ingreso/,
    parametros: z.strictObject({
      ...dateRangeShape, agrupar: z.enum(['dia', 'semana', 'mes']).optional(), ...taxonomyShape('estilo', 'tipo'),
    }),
    period: rangePeriod,
    columnas: [column('Periodo'), column('Prendas vendidas', 'numero'), column('Monto', 'moneda')],
    run: async (params) => (await ReporteService.generar('ventas', reportFilters(params)))
      .map((row) => [row.periodo, row.prendas_vendidas, row.monto_total]),
  },
  {
    consulta: 'inventario_estado',
    descripcion: 'Prendas disponibles, reservadas y vendidas',
    pattern: /stock|inventario|disponible|prendas tengo/,
    parametros: z.strictObject(taxonomyShape('estilo', 'coleccion', 'tipo')),
    period: snapshotPeriod,
    columnas: [column('Estado'), column('Prendas', 'numero')],
    run: async (filters) => (await ReporteService.generar('inventario', filters))
      .map((row) => [row.estado, row.total])
      .sort(([a], [b]) => a.localeCompare(b)),
    detail: availableProducts,
  },
]);

export const findQuery = (name) => QUERY_CATALOG.find(({ consulta }) => consulta === name);
