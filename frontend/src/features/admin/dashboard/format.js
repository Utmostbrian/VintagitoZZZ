import { env } from '@/lib/env';

const countFormatter = new Intl.NumberFormat(env.locale);
const percentFormatter = new Intl.NumberFormat(env.locale, { style: 'percent', maximumFractionDigits: 1 });
const signedPercentFormatter = new Intl.NumberFormat(env.locale, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const signedPointsFormatter = new Intl.NumberFormat(env.locale, { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export const formatCount = (value) => countFormatter.format(value);

/** `value` en puntos porcentuales (18.5 → «18,5 %»), como lo entrega el API. */
export const formatPercentPoints = (value) => percentFormatter.format(value / 100);

export const formatShare = (part, total) => percentFormatter.format(total ? Math.round((part / total) * 100) / 100 : 0);

const NO_BASELINE = 'Sin datos del periodo anterior';

/**
 * Variación frente al periodo anterior (TRD 2, Dashboard). Un KPI que ya es porcentaje se compara
 * en puntos para no mostrar «porcentaje de un porcentaje».
 */
export function describeChange({ valor, anterior }, { inPoints = false } = {}) {
  if (inPoints) return `${signedPointsFormatter.format(valor - anterior)} pts frente al periodo anterior`;
  if (!anterior) return NO_BASELINE;
  // Base en valor absoluto: con un anterior negativo (venta bajo costo) el signo sigue la dirección del cambio.
  return `${signedPercentFormatter.format((valor - anterior) / Math.abs(anterior))} frente al periodo anterior`;
}

const dayFormatter = new Intl.DateTimeFormat(env.locale, { day: '2-digit' });
const dayMonthFormatter = new Intl.DateTimeFormat(env.locale, { day: '2-digit', month: 'short' });

// `hasta` es exclusivo en el API: el último día del tramo es el instante anterior.
const rangeDates = ({ desde, hasta }) => [new Date(desde), new Date(new Date(hasta).getTime() - 1)];

export const formatWeekAxis = (week) => dayFormatter.formatRange(...rangeDates(week));
export const formatWeekLong = (week) => dayMonthFormatter.formatRange(...rangeDates(week));
