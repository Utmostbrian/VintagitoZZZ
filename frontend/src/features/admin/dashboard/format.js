import { env } from '@/lib/env';

const countFormatter = new Intl.NumberFormat(env.locale);
const percentFormatter = new Intl.NumberFormat(env.locale, { style: 'percent', maximumFractionDigits: 1 });

export const formatCount = (value) => countFormatter.format(value);

/** `value` en puntos porcentuales (18.5 → «18,5 %»), como lo entrega el API. */
export const formatPercentPoints = (value) => percentFormatter.format(value / 100);

export const formatShare = (part, total) => percentFormatter.format(total ? Math.round((part / total) * 100) / 100 : 0);

const dayFormatter = new Intl.DateTimeFormat(env.locale, { day: '2-digit' });
const dayMonthFormatter = new Intl.DateTimeFormat(env.locale, { day: '2-digit', month: 'short' });

// `hasta` es exclusivo en el API: el último día del tramo es el instante anterior.
const rangeDates = ({ desde, hasta }) => [new Date(desde), new Date(new Date(hasta).getTime() - 1)];

export const formatWeekAxis = (week) => dayFormatter.formatRange(...rangeDates(week));
export const formatWeekLong = (week) => dayMonthFormatter.formatRange(...rangeDates(week));
