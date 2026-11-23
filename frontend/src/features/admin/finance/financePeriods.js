import { env } from '@/lib/env';

const pad = (value) => String(value).padStart(2, '0');
const THIRD_ENDS = [10, 20];

/** Fecha local AAAA-MM-DD: el período lo elige la persona en su zona horaria. */
export const toIsoDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const monthKey = (date) => toIsoDay(date).slice(0, 7);
const fromIsoDay = (isoDay) => new Date(`${isoDay}T12:00:00Z`);

const monthShort = new Intl.DateTimeFormat(env.locale, { month: 'short', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat(env.locale, { month: 'long', timeZone: 'UTC' });

export function lastDaysRange(days, today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
  return { desde: toIsoDay(start), hasta: toIsoDay(today) };
}

/** Tramos del reporte financiero mensual de P-11: del 1 al 10, del 11 al 20 y del 21 al cierre. */
export function monthThirds(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return [1, ...THIRD_ENDS.map((end) => end + 1)].map((startDay, index) => ({
    desde: `${month}-${pad(startDay)}`,
    hasta: `${month}-${pad(THIRD_ENDS[index] ?? lastDay)}`,
  }));
}

export const recentMonths = (count, today = new Date()) =>
  Array.from({ length: count }, (_, index) => monthKey(new Date(today.getFullYear(), today.getMonth() - index, 1)));

export const previousMonth = (today = new Date()) => recentMonths(2, today)[1];

export function formatChange(value, previous) {
  if (!previous) return 'Sin datos del período anterior';
  // Se divide por el valor absoluto para que una ganancia negativa que mejora no se lea como caída.
  const percent = Math.round(((value - previous) / Math.abs(previous)) * 100);
  return `${percent > 0 ? '+' : ''}${percent}% vs. período anterior`;
}

export function formatDayRange({ desde, hasta }, { withYear = false } = {}) {
  const end = fromIsoDay(hasta);
  const shortMonth = (date) => monthShort.format(date).replace('.', '');
  const start = desde.slice(0, 7) === hasta.slice(0, 7) ? desde.slice(8) : `${desde.slice(8)} ${shortMonth(fromIsoDay(desde))}`;
  const label = `${start}–${hasta.slice(8)} ${shortMonth(end)}`;
  return withYear ? `${label} ${end.getUTCFullYear()}` : label;
}

export function formatMonth(month) {
  const name = monthLong.format(fromIsoDay(`${month}-01`));
  return `${name[0].toUpperCase()}${name.slice(1)} ${month.slice(0, 4)}`;
}
