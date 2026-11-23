import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';

const numberFormatter = new Intl.NumberFormat(env.locale);
const dateFormatter = new Intl.DateTimeFormat(env.locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const FORMATTERS = {
  moneda: formatPrice,
  numero: (value) => numberFormatter.format(value),
  porcentaje: (value) => `${numberFormatter.format(value)}%`,
  fecha: (value) => dateFormatter.format(new Date(ISO_DAY.test(value) ? `${value}T12:00:00Z` : value)),
};

/** Formatea un valor según el `formato` que declara el reporte (TRD §4, reportes). */
export function formatCell(value, format) {
  if (value === null || value === undefined || value === '') return '—';
  return (FORMATTERS[format] ?? String)(value);
}

export const formatNumber = FORMATTERS.numero;
export const formatDate = FORMATTERS.fecha;
