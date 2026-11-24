import { test, describe } from 'node:test';
import assert from 'node:assert';
import { hashPassword, comparePassword } from '../../src/utils/password.js';
import { signAccessToken, verifyToken } from '../../src/utils/jwt.js';

describe('Pruebas unitarias de Autenticación y Criptografía', () => {
  test('hashPassword y comparePassword validan correctamente la contraseña', async () => {
    const clave = 'Vintagito2026!';
    const hash = await hashPassword(clave);

    assert.notStrictEqual(hash, clave);
    const esValida = await comparePassword(clave, hash);
    assert.strictEqual(esValida, true);

    const esInvalida = await comparePassword('ClaveIncorrecta', hash);
    assert.strictEqual(esInvalida, false);
  });

  test('signAccessToken y verifyToken emiten y verifican tokens con HS256', () => {
    const payload = { id: '650c1f1e1f1e1f1e1f1e1f1e', email: 'admin@vintagitozzz.com', rol: 'admin' };
    const token = signAccessToken(payload);

    assert.ok(token);
    const decoded = verifyToken(token);
    assert.strictEqual(decoded.email, payload.email);
    assert.strictEqual(decoded.rol, payload.rol);
  });
});
