import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '../db';

const API = 'http://localhost';
const ADMIN_EMAIL = db.users.find((user) => user.rol === 'admin').email;
const NEW_PASSWORD = 'OtraClave9x';

const send = (method, path, body) =>
  fetch(`${API}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const login = (email, password) => send('POST', '/api/auth/login', { email, password });
const logout = () => send('POST', '/api/auth/logout');
const updateProfile = (body) => send('PATCH', '/api/auth/perfil', body);

async function recoverPassword(password) {
  await send('POST', '/api/auth/recuperar', { email: ADMIN_EMAIL });
  const verified = await send('POST', '/api/auth/recuperar/verificar', {
    email: ADMIN_EMAIL,
    codigo: db.passwordResets.get(ADMIN_EMAIL).code,
  });
  const { reset_token: resetToken } = await verified.json();
  await send('POST', '/api/auth/recuperar/cambiar', { reset_token: resetToken, password });
}

afterEach(() => logout());

describe('PATCH /api/auth/perfil (mock)', () => {
  it('aplica la contraseña nueva: el siguiente inicio de sesión la exige y rechaza la anterior', async () => {
    await login(ADMIN_EMAIL, env.mockAdminPassword);
    const response = await updateProfile({ password_actual: env.mockAdminPassword, password_nueva: NEW_PASSWORD });
    expect(response.status).toBe(200);
    await logout();
    expect((await login(ADMIN_EMAIL, NEW_PASSWORD)).status).toBe(200);
    await logout();
    expect((await login(ADMIN_EMAIL, env.mockAdminPassword)).status).toBe(401);
  });

  it('al cambiar el correo conserva la contraseña recuperada', async () => {
    const recovered = 'Recuperada7z';
    const newEmail = 'nuevo-admin@vintagitozzz.test';
    await recoverPassword(recovered);
    await login(ADMIN_EMAIL, recovered);
    expect((await updateProfile({ email: newEmail, password_actual: recovered })).status).toBe(200);
    await logout();
    expect((await login(newEmail, recovered)).status).toBe(200);
  });
});
