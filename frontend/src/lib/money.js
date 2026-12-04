import { env } from './env';

const priceFormatter = new Intl.NumberFormat(env.locale, {
  style: 'currency',
  currency: env.currencyCode,
  // narrowSymbol y no symbol: Chrome en Android trae datos de idioma recortados y, sin es-BO, «symbol» cae a «BOB 80».
  currencyDisplay: 'narrowSymbol',
  maximumFractionDigits: 0,
});

/** Precio con la moneda configurada para el entorno (PRD: una sola moneda en esta fase). */
export const formatPrice = (amount) => priceFormatter.format(amount);

/** Símbolo de la moneda configurada («Bs» en es-BO), para rotular campos de precio, ejes y totales. */
export const currencySymbol = priceFormatter.formatToParts(0).find((part) => part.type === 'currency').value;

/** Nombre en plural de la moneda configurada («bolivianos» en es-BO), para textos como «En bolivianos (Bs)». */
export const currencyPluralName = new Intl.NumberFormat(env.locale, {
  style: 'currency',
  currency: env.currencyCode,
  currencyDisplay: 'name',
})
  .formatToParts(2)
  .find((part) => part.type === 'currency').value;
