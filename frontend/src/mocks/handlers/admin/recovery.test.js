import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db';

const API = 'http://localhost';
const ADMIN_EMAIL = db.users.find((user) => user.rol === 'admin').email;
const CODE_LIFETIME_MS = 10 * 60_000;

const post = (path, body) =>
  fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const issuedCode = () => db.passwordResets.get(ADMIN_EMAIL).code;
const wrongCodeFor = (code) => (code === '000000' ? '111111' : '000000');
const verify = (codigo) => post('/api/auth/recuperar/verificar', { email: ADMIN_EMAIL, codigo });

async function verifiedToken() {
  await post('/api/auth/recuperar', { email: ADMIN_EMAIL });
  const response = await verify(issuedCode());
  return (await response.json()).reset_token;
}

afterEach(() => vi.restoreAllMocks());

describe('Recuperación de contraseña (mock, docs/api/openapi-panel-adicional.yaml)', () => {
  it('responde 202 exista o no el correo y solo genera código para cuentas activas', async () => {
    const known = await post('/api/auth/recuperar', { email: ADMIN_EMAIL });
    const unknown = await post('/api/auth/recuperar', { email: 'nadie@vintagitozzz.test' });
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(issuedCode()).toMatch(/^\d{6}$/);
    expect(db.passwordResets.has('nadie@vintagitozzz.test')).toBe(false);
  });

  it('rechaza un código incorrecto con 401', async () => {
    await post('/api/auth/recuperar', { email: ADMIN_EMAIL });
    const response = await verify(wrongCodeFor(issuedCode()));
    expect(response.status).toBe(401);
    expect((await response.json()).error.codigo).toBe('CODIGO_INVALIDO');
  });

  it('el código vence a los 10 minutos', async () => {
    await post('/api/auth/recuperar', { email: ADMIN_EMAIL });
    const issuedAt = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(issuedAt + CODE_LIFETIME_MS + 1);
    expect((await verify(issuedCode())).status).toBe(401);
  });

  it('invalida el código tras 5 intentos fallidos', async () => {
    await post('/api/auth/recuperar', { email: ADMIN_EMAIL });
    const code = issuedCode();
    for (let attempt = 0; attempt < 5; attempt += 1) await verify(wrongCodeFor(code));
    expect((await verify(code)).status).toBe(401);
  });

  it('cambia la clave con el reset_token y no deja reutilizarlo', async () => {
    const resetToken = await verifiedToken();
    const changed = await post('/api/auth/recuperar/cambiar', { reset_token: resetToken, password: 'NuevaClave1' });
    expect(changed.status).toBe(204);
    const reused = await post('/api/auth/recuperar/cambiar', { reset_token: resetToken, password: 'NuevaClave1' });
    expect(reused.status).toBe(401);
  });

  it('responde 422 si la clave no tiene 8 caracteres con mayúsculas y minúsculas', async () => {
    const resetToken = await verifiedToken();
    const response = await post('/api/auth/recuperar/cambiar', { reset_token: resetToken, password: 'minusculas' });
    expect(response.status).toBe(422);
  });
});
