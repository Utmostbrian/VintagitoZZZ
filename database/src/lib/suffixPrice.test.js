import { describe, expect, it } from 'vitest';
import { createSuffixPriceFormatter } from './suffixPrice.js';

describe('createSuffixPriceFormatter', () => {
  const formatPrice = createSuffixPriceFormatter({ locale: 'es-BO', currency: 'BOB' });

  it.each([
    [10, '10bs'],
    [0, '0bs'],
    [1200, '1.200bs'],
    [10.5, '10,50bs'],
    [-15, '-15bs'],
  ])('escribe %s como «%s»: número, sin decimales si es entero, y el símbolo en minúscula pegado', (amount, text) => {
    expect(formatPrice(amount)).toBe(text);
  });

  it('saca el sufijo de la moneda configurada, no de un texto fijo', () => {
    expect(createSuffixPriceFormatter({ locale: 'es-BO', currency: 'XTS' })(10)).toBe('10xts');
  });
});
