import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { ADMIN_SECTIONS } from '../shell/sections';

const timeFormatter = new Intl.DateTimeFormat(env.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayFormatter = new Intl.DateTimeFormat(env.locale, { day: 'numeric', month: 'short' });
// Las fechas del periodo llegan como AAAA-MM-DD (sin hora): se muestran en UTC para no correr el día.
const periodFormatter = new Intl.DateTimeFormat(env.locale, { dateStyle: 'medium', timeZone: 'UTC' });
const numberFormatter = new Intl.NumberFormat(env.locale);
const percentFormatter = new Intl.NumberFormat(env.locale, { style: 'percent', maximumFractionDigits: 1 });

const sameDay = (a, b) => a.toDateString() === b.toDateString();

export const isToday = (isoDate) => sameDay(new Date(isoDate), new Date());

export const formatTime = (isoDate) => timeFormatter.format(new Date(isoDate));

/** «Hoy», «Ayer» o la fecha corta, como en la lista de conversaciones del wireframe. */
export function formatDay(isoDate) {
  const date = new Date(isoDate);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, new Date())) return 'Hoy';
  if (sameDay(date, yesterday)) return 'Ayer';
  return dayFormatter.format(date);
}

export function formatPeriod({ desde, hasta }) {
  const until = periodFormatter.format(new Date(hasta));
  return desde ? `${periodFormatter.format(new Date(desde))} al ${until}` : `al ${until}`;
}

const VALUE_FORMATTERS = {
  moneda: formatPrice,
  porcentaje: (value) => percentFormatter.format(value / 100),
  numero: (value) => numberFormatter.format(value),
  texto: (value) => value,
};

export const formatCell = (value, formato) => (VALUE_FORMATTERS[formato] ?? VALUE_FORMATTERS.texto)(value);

/** Sección del panel cuyo reporte respalda cada consulta del catálogo cerrado (RF-24: «enlace al reporte»). */
const QUERY_SECTION_PATHS = {
  ventas_periodo: 'finanzas',
  ganancia_periodo: 'finanzas',
  mas_vendidos: 'finanzas',
  sell_through: 'finanzas',
  dias_hasta_venta: 'finanzas',
  clientes_segmento: 'finanzas',
  pedidos_estado: 'finanzas',
  inventario_estado: 'inventario',
  inventario_antiguedad: 'inventario',
  prediccion_demanda: 'inventario',
  kpi_resumen: '',
};

const sectionByPath = (path) => ADMIN_SECTIONS.find((section) => section.path === path);

export const REPORTS_SECTION = sectionByPath('finanzas');

export function sectionForQuery(consulta) {
  const path = QUERY_SECTION_PATHS[consulta];
  return path === undefined ? null : sectionByPath(path);
}

export const sectionHref = (section) => `/admin/${section.path}`.replace(/\/$/, '');
