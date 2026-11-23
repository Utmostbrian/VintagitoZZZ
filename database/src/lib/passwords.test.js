import { describe, expect, it } from 'vitest';
import { hashPassword, hashToken, verifyPassword } from './passwords';

describe('contraseñas (TRD §5)', () => {
  it('usa argon2id y verifica solo la contraseña correcta', async () => {
    const hash = await hashPassword('clave-de-prueba-larga');
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(hash, 'clave-de-prueba-larga')).toBe(true);
    expect(await verifyPassword(hash, 'otra-clave')).toBe(false);
  });

  it('responde false ante un hash corrupto en lugar de lanzar', async () => {
    expect(await verifyPassword('no-es-un-hash', 'clave')).toBe(false);
  });

  it('hashea el refresh token de forma determinista para buscarlo por índice', () => {
    expect(hashToken('token')).toBe(hashToken('token'));
    expect(hashToken('token')).not.toBe(hashToken('otro'));
  });
});
