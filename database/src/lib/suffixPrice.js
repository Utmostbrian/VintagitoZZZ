/**
 * Formateador de montos «número + símbolo en minúscula», sin espacio y sin decimales si el monto es entero
 * (`10bs`, `10,50bs` con BOB en es-BO). El sufijo sale del símbolo que Intl da a la moneda configurada.
 */
export function createSuffixPriceFormatter({ locale, currency }) {
  const suffix = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((part) => part.type === 'currency')
    .value.toLowerCase();
  const amountFormatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    trailingZeroDisplay: 'stripIfInteger',
  });
  return (amount) => `${amountFormatter.format(amount)}${suffix}`;
}
