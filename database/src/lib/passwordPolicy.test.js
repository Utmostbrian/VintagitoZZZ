import { describe, expect, it } from 'vitest';
import { isStrongPassword, MIN_PASSWORD_LENGTH } from './passwordPolicy';

describe('política de contraseña (TRD §5)', () => {
  it('acepta el largo mínimo con mayúscula y minúscula', () => {
    expect(isStrongPassword('Ab'.padEnd(MIN_PASSWORD_LENGTH, 'c'))).toBe(true);
  });

  it('rechaza una clave más corta que el mínimo', () => {
    expect(isStrongPassword('Ab'.padEnd(MIN_PASSWORD_LENGTH - 1, 'c'))).toBe(false);
  });

  it('rechaza una clave sin mayúscula o sin minúscula', () => {
    expect(isStrongPassword('a'.repeat(MIN_PASSWORD_LENGTH))).toBe(false);
    expect(isStrongPassword('A'.repeat(MIN_PASSWORD_LENGTH))).toBe(false);
  });
});
