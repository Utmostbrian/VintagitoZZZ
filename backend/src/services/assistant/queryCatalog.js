import { CUSTOMER_SEGMENTS, Coleccion, GarmentType, ORDER_STATES, Order, Product, Style } from '@vintagitozzz/database';
import { z } from 'zod';
import PrediccionService from '../PrediccionService.js';
import ReporteService from '../ReporteService.js';

const isoDay = (date) => date.toISOString().slice(0, 10);
const today = () => isoDay(new Date());
const column = (etiqueta, formato = 'texto') => ({ etiqueta, formato });

const dateRangeShape = { desde: z.iso.date().optional(), hasta: z.iso.date().optional() };
const noParams = z.strictObject({});
const dateRangeParams = z.strictObject(dateRangeShape);

const snapshotPeriod = () => ({ desde: null, hasta: today() });
const rangePeriod = ({ desde, hasta }) => ({ desde: desde ?? null, hasta: hasta ?? today() });

function currentMonthPeriod() {
  const now = new Date();
  return { desde: isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))), hasta: isoDay(now) };
}

// ReporteService compara instantes: el día `hasta` se incluye completo.
const reportRange = ({ desde, hasta }) => ({
  ...(desde && { desde: `${desde}T00:00:00.000Z` }),
  ...(hasta && { hasta: `${hasta}T23:59:59.999Z` }),
});

function soldWithin(params) {
  const { desde, hasta } = reportRange(params);
  if (!desde && !hasta) return {};
  return { fecha_venta: { ...(desde && { $gte: new Date(desde) }), ...(hasta && { $lte: new Date(hasta) }) } };
}

const SALES_DIMENSIONS = Object.freeze({
  estilo: { field: '$estilo_id', model: Style },
  coleccion: { field: '$coleccion_id', model: Coleccion },
  tipo: { field: '$tipo_id', model: GarmentType },
});

async function topSellers({ dimension, ...range }) {
  const { field, model } = SALES_DIMENSIONS[dimension];
  const groups = await Product.aggregate([
    { $match: { estado_stock: 'vendida', ...soldWithin(range) } },
    { $group: { _id: field, vendidas: { $sum: 1 } } },
    {
      $lookup: {
        from: model.collection.name, localField: '_id', foreignField: '_id', as: 'grupo',
        pipeline: [{ $project: { nombre: 1 } }],
      },
    },
    { $sort: { vendidas: -1, _id: 1 } },
  ]);
  return groups.map(({ grupo, vendidas }) => [grupo[0]?.nombre ?? 'Sin asignar', vendidas]);
}

async function ordersByState({ estado }) {
  const [groups, activeReservations] = await Promise.all([
    Order.aggregate([
      { $match: estado ? { estado_flujo: estado } : {} },
      { $group: { _id: '$estado_flujo', pedidos: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Product.countDocuments({ estado_stock: 'reservada' }),
  ]);
  return [...groups.map(({ _id, pedidos }) => [_id, pedidos]), ['reservas activas', activeReservations]];
}

async function demandForecast() {
  const { predicciones } = await PrediccionService.consultar();
  return predicciones.map(({ estilo_id: estilo, tipo_id: tipo, semana, esperado }) => [
    estilo?.nombre ?? 'Sin estilo', tipo?.nombre ?? 'Sin tipo', isoDay(new Date(semana)), esperado,
  ]);
}

/**
 * Catálogo cerrado del asistente (TRD §4.4). El orden importa: el planificador por palabras clave, que se usa
 * si el servicio de IA no responde, toma la primera consulta cuyo `pattern` coincide con la pregunta.
 */
export const QUERY_CATALOG = Object.freeze([
  {
    consulta: 'prediccion_demanda',
    descripcion: 'Demanda esperada por estilo y tipo de prenda',
    pattern: /predic|demanda|conviene traer|proximas semanas/,
    parametros: noParams,
    period: snapshotPeriod,
    columnas: [column('Estilo'), column('Tipo'), column('Semana'), column('Esperado', 'numero')],
    run: demandForecast,
    emptyText: 'Todavía no hay una predicción entrenada. Entrénala desde Inventario para ver la demanda esperada.',
  },
  {
    consulta: 'ganancia_periodo',
    descripcion: 'Ganancia y prendas sin costo cargado',
    pattern: /gananc|utilidad|margen/,
    parametros: dateRangeParams,
    period: rangePeriod,
    columnas: [column('Ganancia', 'moneda'), column('Prendas sin costo', 'numero')],
    run: async (params) => {
      const { ganancia_neta: profit, prendas_sin_costo: withoutCost } = await ReporteService.generar(
        'ganancia', reportRange(params),
      );
      return [[profit, withoutCost]];
    },
  },
  {
    consulta: 'sell_through',
    descripcion: 'Porcentaje vendido sobre publicado',
    pattern: /sell.?through|porcentaje vendido/,
    parametros: dateRangeParams,
    period: rangePeriod,
    columnas: [column('Colección'), column('Sell-through', 'porcentaje')],
    run: async (params) => (await ReporteService.generar('sell_through', reportRange(params)))
      .map((row) => [row.coleccion_nombre, row.sell_through_porcentaje]),
  },
  {
    consulta: 'dias_hasta_venta',
    descripcion: 'Mediana de días hasta la venta',
    pattern: /dias.*vend|tarda|demora/,
    parametros: dateRangeParams,
    period: rangePeriod,
    columnas: [column('Estilo'), column('Mediana de días', 'numero')],
    run: async (params) => (await ReporteService.generar('dias_hasta_venta', reportRange(params)))
      .map((row) => [row.estilo_nombre, row.mediana_dias]),
  },
  {
    consulta: 'inventario_antiguedad',
    descripcion: 'Prendas disponibles por antigüedad y lista de revisión',
    pattern: /antig|sin vender|revision/,
    parametros: noParams,
    period: snapshotPeriod,
    columnas: [column('Tramo'), column('Prendas', 'numero')],
    run: async () => {
      const { tramos, revision_mayor_60: toReview } = await ReporteService.generar('antiguedad');
      const available = tramos.reduce((total, { count }) => total + count, 0);
      return [['Disponibles publicadas', available], ['Más de 60 días (revisar)', toReview.length]];
    },
  },
  {
    consulta: 'mas_vendidos',
    descripcion: 'Estilos, colecciones o tipos de prenda más vendidos',
    pattern: /mas vendid|mejor(es)? vendid|\btop\b/,
    parametros: z.strictObject({ dimension: z.enum(Object.keys(SALES_DIMENSIONS)).default('estilo'), ...dateRangeShape }),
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
    parametros: z.strictObject({ estado: z.enum(ORDER_STATES).optional() }),
    period: snapshotPeriod,
    columnas: [column('Estado'), column('Pedidos', 'numero')],
    run: ordersByState,
  },
  {
    consulta: 'kpi_resumen',
    descripcion: 'Indicadores del dashboard del mes en curso',
    pattern: /resumen|kpi|indicador/,
    parametros: noParams,
    period: currentMonthPeriod,
    columnas: [
      column('Ventas', 'moneda'),
      column('Pedidos pendientes', 'numero'),
      column('Prendas disponibles', 'numero'),
      column('Prendas con más de 60 días', 'numero'),
    ],
    run: async () => {
      const kpis = await ReporteService.resumenKpi(currentMonthPeriod());
      return [[kpis.ventas_periodo, kpis.pedidos_pendientes, kpis.prendas_disponibles, kpis.prendas_mas_60_dias]];
    },
  },
  {
    consulta: 'ventas_periodo',
    descripcion: 'Monto y cantidad de prendas vendidas',
    pattern: /venta|vendi|ingreso/,
    parametros: z.strictObject({ ...dateRangeShape, agrupar: z.enum(['dia', 'semana', 'mes']).optional() }),
    period: rangePeriod,
    columnas: [column('Periodo'), column('Prendas vendidas', 'numero'), column('Monto', 'moneda')],
    run: async ({ agrupar, ...range }) => (await ReporteService.generar('ventas', { ...reportRange(range), agrupar }))
      .map((row) => [row.periodo, row.prendas_vendidas, row.monto_total]),
  },
  {
    consulta: 'inventario_estado',
    descripcion: 'Prendas disponibles, reservadas y vendidas',
    pattern: /stock|inventario|disponible|prendas tengo/,
    parametros: noParams,
    period: snapshotPeriod,
    columnas: [column('Estado'), column('Prendas', 'numero')],
    run: async () => (await ReporteService.generar('inventario'))
      .map((row) => [row.estado, row.total])
      .sort(([a], [b]) => a.localeCompare(b)),
  },
]);

export const findQuery = (name) => QUERY_CATALOG.find(({ consulta }) => consulta === name);
