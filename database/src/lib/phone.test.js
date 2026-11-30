import { describe, expect, it } from 'vitest';
import { PHONE_DIGITS_PATTERN } from './constants';
import { normalizePhone } from './phone';

describe('normalizePhone (TRD §3: un cliente por teléfono)', () => {
  it.each(['+591 7123 4567', '59171234567', '+591-7123-4567', '(591) 7123.4567', ' 591 71234567 '])(
    'deja solo los dígitos de %o',
    (phone) => {
      expect(normalizePhone(phone)).toBe('59171234567');
    },
  );

  it('no agrega prefijos de país ni corrige letras: el patrón decide si es válido', () => {
    expect(normalizePhone('71234567')).toBe('71234567');
    expect(PHONE_DIGITS_PATTERN.test(normalizePhone('591 abc 4567'))).toBe(false);
  });
});
