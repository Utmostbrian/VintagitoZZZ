import { env } from './env';

const priceFormatter = new Intl.NumberFormat(env.locale, {
  style: 'currency',
  currency: env.currencyCode,
  currencyDisplay: 'symbol',
  maximumFractionDigits: 0,
});

/** Precio con la moneda configurada para el entorno (PRD: una sola moneda en esta fase). */
export const formatPrice = (amount) => priceFormatter.format(amount);
