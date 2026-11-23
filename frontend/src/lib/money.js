import { env } from './env';

const priceFormatter = new Intl.NumberFormat(env.locale, {
  style: 'currency',
  currency: env.currencyCode,
  currencyDisplay: 'symbol',
  maximumFractionDigits: 0,
});

/** Precio con la moneda configurada para el entorno (PRD: una sola moneda en esta fase). */
export const formatPrice = (amount) => priceFormatter.format(amount);

/** Símbolo de la moneda configurada (p. ej. «Bs»), para rotular ejes y totales sin repetir el código ISO. */
export const currencySymbol = priceFormatter.formatToParts(0).find((part) => part.type === 'currency').value;
