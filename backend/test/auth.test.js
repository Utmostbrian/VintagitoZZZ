import { hashPassword, PasswordReset, RefreshToken, User, verifyPassword } from '@vintagitozzz/database';
import { PROXY_SECRET_HEADER } from '@vintagitozzz/database/constants';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import config from '../src/config/env.js';

// Envuelve verifyPassword sin cambiarlo para contar cuántas comparaciones argon2 paga cada petición.
vi.mock('@vintagitozzz/database', async (importOriginal) => {
  const database = await importOriginal();
  return { ...database, verifyPassword: vi.fn(database.verifyPassword) };
});

const PASSWORD = 'ClaveSintetica2026';
const NEW_PASSWORD = 'OtraClaveSintetica2026';
const REFRESH_COOKIE = 'refresh_token';
const MAX_FAILED_LOGINS = 5;
const MAX_CODE_ATTEMPTS = 5;

let memoryDb;
let userCount = 0;

beforeAll(async () => {
  memoryDb = await startMemoryDb();
});

afterAll(async () => {
  await memoryDb?.stop();
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function createUser({ rol = 'admin', activo = true } = {}) {
  userCount += 1;
  const email = `usuario${userCount}@example.test`;
  const user = await User.create({ nombre: `Usuario ${userCount}`, email, rol, activo, password_hash: await hashPassword(PASSWORD) });
  return { user, email };
}

const login = (email, password = PASSWORD) => request(app).post('/api/auth/login').send({ email, password });

// Vercel reescribe X-Forwarded-For con la IP del visitante y Render agrega la IP de salida de Vercel.
const VERCEL_EGRESS_IP = '203.0.113.50';
const loginFrom = ({ forwardedFor, proxySecret }, email, password) => {
  const pending = login(email, password).set('X-Forwarded-For', forwardedFor);
  return proxySecret ? pending.set(PROXY_SECRET_HEADER, proxySecret) : pending;
};
const viaStoreProxy = (visitorIp) => ({ forwardedFor: `${visitorIp}, ${VERCEL_EGRESS_IP}`, proxySecret: config.PROXY_SECRET });

function refreshCookieOf(response) {
  return response.headers['set-cookie']?.find((cookie) => cookie.startsWith(`${REFRESH_COOKIE}=`));
}

const cookieValue = (setCookie) => setCookie.split(';')[0];

const refreshWith = (cookie) => request(app).post('/api/auth/refresh').set('Cookie', cookie);

/** Lleva la rotación de los tokens del usuario a antes de la ventana de gracia del reuso. */
async function outlastReuseGrace(userId) {
  const rotatedAt = new Date(Date.now() - config.REFRESH_REUSE_GRACE_MS - 1);
  await RefreshToken.updateMany({ user_id: userId, reemplazado_por: { $ne: null } }, { revocado_en: rotatedAt });
}

async function loggedIn(options) {
  const { user, email } = await createUser(options);
  const response = await login(email);
  return { user, email, accessToken: response.body.access_token, cookie: cookieValue(refreshCookieOf(response)) };
}

function captureMail() {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 201 }));
}

async function sentCode(fetchSpy) {
  await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalled());
  const [, init] = fetchSpy.mock.calls.at(-1);
  return JSON.parse(init.body).textContent.match(/\b(\d{6})\b/)[1];
}

describe('POST /api/auth/login', () => {
  it('devuelve el token de acceso, el usuario y la cookie de refresco', async () => {
    const { user, email } = await createUser();
    const response = await login(email.toUpperCase());
    expect(response.status).toBe(200);
    expect(response.body.access_token).toEqual(expect.any(String));
    expect(response.body.usuario).toEqual({ id: user.id, nombre: user.nombre, email, rol: 'admin' });
    const cookie = refreshCookieOf(response);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(await RefreshToken.countDocuments({ user_id: user._id })).toBe(1);
  });

  it('responde 401 CREDENCIALES_INVALIDAS con una contraseña incorrecta', async () => {
    const { email } = await createUser();
    const response = await login(email, 'ClaveEquivocada2026');
    expect(response.status).toBe(401);
    expect(response.body.error).toMatchObject({ codigo: 'CREDENCIALES_INVALIDAS', mensaje: 'Correo o contraseña incorrectos' });
  });

  it('responde 401 a un usuario inactivo', async () => {
    const { email } = await createUser({ activo: false });
    expect((await login(email)).status).toBe(401);
  });

  it('bloquea con 429 ACCESO_BLOQUEADO tras 5 intentos fallidos', async () => {
    const { email } = await createUser();
    for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt += 1) {
      expect((await login(email, 'ClaveEquivocada2026')).status).toBe(401);
    }
    const response = await login(email);
    expect(response.status).toBe(429);
    expect(response.body.error.codigo).toBe('ACCESO_BLOQUEADO');
  });

  it('detrás del proxy de la tienda bloquea al visitante y no a todos los que comparten la IP de Vercel', async () => {
    const { email } = await createUser();
    for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt += 1) {
      expect((await loginFrom(viaStoreProxy('198.51.100.1'), email, 'ClaveEquivocada2026')).status).toBe(401);
    }
    expect((await loginFrom(viaStoreProxy('198.51.100.1'), email)).status).toBe(429);
    expect((await loginFrom(viaStoreProxy('198.51.100.2'), email)).status).toBe(200);
  });

  it.each([
    ['sin el secreto del proxy', undefined],
    ['con un secreto equivocado', 'secreto-equivocado-del-proxy-de-la-tienda-32'],
    ['con un secreto de otro largo', 'corto'],
  ])('%s, una X-Forwarded-For inventada no esquiva el bloqueo', async (_case, proxySecret) => {
    const { email } = await createUser();
    const forgedFrom = (forgedIp) => ({ forwardedFor: `${forgedIp}, 203.0.113.60`, proxySecret });
    for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt += 1) {
      expect((await loginFrom(forgedFrom(`198.51.100.${10 + attempt}`), email, 'ClaveEquivocada2026')).status).toBe(401);
    }
    expect((await loginFrom(forgedFrom('198.51.100.99'), email)).status).toBe(429);
  });

  it('valida el cuerpo con 422 DATOS_INVALIDOS', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'no-es-correo' });
    expect(response.status).toBe(422);
    expect(response.body.error.codigo).toBe('DATOS_INVALIDOS');
  });
});

describe('POST /api/auth/refresh', () => {
  it('rota la cookie y devuelve un token nuevo con el usuario', async () => {
    const { user, cookie } = await loggedIn();
    const response = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.usuario.id).toBe(user.id);
    expect(response.body.access_token).toEqual(expect.any(String));
    expect(cookieValue(refreshCookieOf(response))).not.toBe(cookie);
  });

  it('rechaza reusar una cookie rotada fuera de la ventana de gracia y revoca la sesión', async () => {
    const { user, cookie } = await loggedIn();
    const rotated = await refreshWith(cookie);
    await outlastReuseGrace(user._id);
    const reuse = await refreshWith(cookie);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.codigo).toBe('SESION_VENCIDA');
    expect((await refreshWith(cookieValue(refreshCookieOf(rotated)))).status).toBe(401);
  });

  it('un reuso dentro de la ventana de gracia no cierra la sesión que ganó la rotación', async () => {
    const { cookie } = await loggedIn();
    const rotated = await refreshWith(cookie);
    expect((await refreshWith(cookie)).status).toBe(401);
    expect((await refreshWith(cookieValue(refreshCookieOf(rotated)))).status).toBe(200);
  });

  it('una cookie cerrada por logout no cierra las demás sesiones', async () => {
    const { email, cookie: closedCookie } = await loggedIn();
    const otherSession = cookieValue(refreshCookieOf(await login(email)));
    await request(app).post('/api/auth/logout').set('Cookie', closedCookie);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', closedCookie)).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', otherSession)).status).toBe(200);
  });

  it('responde 401 SESION_VENCIDA sin cookie', async () => {
    const response = await request(app).post('/api/auth/refresh');
    expect(response.status).toBe(401);
    expect(response.body.error.codigo).toBe('SESION_VENCIDA');
  });

  it('responde 401 a una cookie JSON de cookie-parser', async () => {
    const response = await request(app).post('/api/auth/refresh').set('Cookie', `${REFRESH_COOKIE}=j:{"$ne":null}`);
    expect(response.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  it('revoca la cookie de refresco y la borra', async () => {
    const { cookie } = await loggedIn();
    const response = await request(app).post('/api/auth/logout').set('Cookie', cookie);
    expect(response.status).toBe(204);
    expect(refreshCookieOf(response)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);
  });
});

describe('rutas protegidas', () => {
  it('responde 401 SESION_VENCIDA sin token', async () => {
    const response = await request(app).get('/api/admin/pedidos');
    expect(response.status).toBe(401);
    expect(response.body.error.codigo).toBe('SESION_VENCIDA');
  });

  it('responde 403 SIN_PERMISO a un rol sin acceso', async () => {
    const { accessToken } = await loggedIn({ rol: 'curador' });
    const response = await request(app).get('/api/admin/pedidos').set('Authorization', `Bearer ${accessToken}`);
    expect(response.status).toBe(403);
    expect(response.body.error.codigo).toBe('SIN_PERMISO');
  });
});

describe('recuperación de contraseña', () => {
  const requestCode = (email) => request(app).post('/api/auth/recuperar').send({ email });
  const verifyCode = (email, codigo) => request(app).post('/api/auth/recuperar/verificar').send({ email, codigo });
  const changePassword = (resetToken, password) =>
    request(app).post('/api/auth/recuperar/cambiar').send({ reset_token: resetToken, password });

  it('responde 202 sin enviar correo cuando la cuenta no existe', async () => {
    const fetchSpy = captureMail();
    const response = await requestCode('nadie@example.test');
    expect(response.status).toBe(202);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('envía el código por Brevo y guarda solo su hash', async () => {
    const fetchSpy = captureMail();
    const { user, email } = await createUser();
    expect((await requestCode(email)).status).toBe(202);
    const code = await sentCode(fetchSpy);
    const [url, init] = fetchSpy.mock.calls.at(-1);
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.headers['api-key']).toBe('test-brevo-key');
    expect(JSON.parse(init.body).to).toEqual([{ email }]);
    const reset = await PasswordReset.findOne({ user_id: user._id });
    expect(reset.codigo_hash).not.toContain(code);
  });

  it('completa el flujo y revoca las sesiones abiertas', async () => {
    const fetchSpy = captureMail();
    const { email, cookie } = await loggedIn();
    await requestCode(email);
    const code = await sentCode(fetchSpy);

    expect((await verifyCode(email, '000000' === code ? '111111' : '000000')).body.error.codigo).toBe('CODIGO_INVALIDO');
    const verified = await verifyCode(email, code);
    expect(verified.status).toBe(200);

    const weak = await changePassword(verified.body.reset_token, 'Clave2026Ab');
    expect(weak.status).toBe(422);
    expect(weak.body.error.codigo).toBe('CLAVE_DEBIL');

    expect((await changePassword(verified.body.reset_token, NEW_PASSWORD)).status).toBe(204);
    expect((await login(email, NEW_PASSWORD)).status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', cookie)).status).toBe(401);

    const reused = await changePassword(verified.body.reset_token, NEW_PASSWORD);
    expect(reused.status).toBe(401);
    expect(reused.body.error.codigo).toBe('TOKEN_INVALIDO');
  });

  it('invalida el código tras 5 intentos fallidos', async () => {
    const fetchSpy = captureMail();
    const { email } = await createUser();
    await requestCode(email);
    const code = await sentCode(fetchSpy);
    const wrongCode = code === '000000' ? '111111' : '000000';
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
      expect((await verifyCode(email, wrongCode)).status).toBe(401);
    }
    expect((await verifyCode(email, code)).status).toBe(401);
  });

  it('no supera el máximo de intentos con verificaciones en paralelo', async () => {
    const fetchSpy = captureMail();
    const { user, email } = await createUser();
    await requestCode(email);
    const code = await sentCode(fetchSpy);
    const parallelAttempts = MAX_CODE_ATTEMPTS * 4;
    const wrongCodes = Array.from({ length: parallelAttempts }, (_, index) =>
      String((Number(code) + index + 1) % 1_000_000).padStart(6, '0'));
    await Promise.all(wrongCodes.map((wrongCode) => verifyCode(email, wrongCode)));
    const reset = await PasswordReset.findOne({ user_id: user._id });
    expect(reset.intentos).toBeLessThanOrEqual(MAX_CODE_ATTEMPTS);
  });

  it('verifica un hash aunque el correo no exista, para no revelarlo por el tiempo de respuesta', async () => {
    vi.mocked(verifyPassword).mockClear();
    expect((await verifyCode('nadie@example.test', '000000')).status).toBe(401);
    expect(verifyPassword).toHaveBeenCalledOnce();
  });

  it('una cookie revocada por el cambio de contraseña no cierra la sesión nueva', async () => {
    const fetchSpy = captureMail();
    const { email, cookie: oldDevice } = await loggedIn();
    await requestCode(email);
    const verified = await verifyCode(email, await sentCode(fetchSpy));
    await changePassword(verified.body.reset_token, NEW_PASSWORD);
    const newDevice = cookieValue(refreshCookieOf(await login(email, NEW_PASSWORD)));
    expect((await request(app).post('/api/auth/refresh').set('Cookie', oldDevice)).status).toBe(401);
    expect((await request(app).post('/api/auth/refresh').set('Cookie', newDevice)).status).toBe(200);
  });

  it('no acepta un token de recuperación como token de acceso', async () => {
    const fetchSpy = captureMail();
    const { email } = await createUser();
    await requestCode(email);
    const verified = await verifyCode(email, await sentCode(fetchSpy));
    const response = await request(app).get('/api/admin/pedidos').set('Authorization', `Bearer ${verified.body.reset_token}`);
    expect(response.status).toBe(401);
  });
});

describe('PATCH /api/auth/perfil', () => {
  const updateProfile = (accessToken, body) =>
    request(app).patch('/api/auth/perfil').set('Authorization', `Bearer ${accessToken}`).send(body);

  it('cambia el nombre y devuelve el usuario', async () => {
    const { user, accessToken } = await loggedIn();
    const response = await updateProfile(accessToken, { nombre: 'Nombre Nuevo' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: user.id, nombre: 'Nombre Nuevo' });
  });

  it('exige la contraseña actual para cambiar la contraseña', async () => {
    const { accessToken } = await loggedIn();
    const response = await updateProfile(accessToken, { password_actual: 'ClaveEquivocada2026', password_nueva: NEW_PASSWORD });
    expect(response.status).toBe(401);
    expect(response.body.error.codigo).toBe('CLAVE_ACTUAL_INCORRECTA');
  });

  it('cambia la contraseña con la actual correcta', async () => {
    const { email, accessToken } = await loggedIn();
    const response = await updateProfile(accessToken, { password_actual: PASSWORD, password_nueva: NEW_PASSWORD });
    expect(response.status).toBe(200);
    expect((await login(email, NEW_PASSWORD)).status).toBe(200);
  });

  it('cambiar la contraseña cierra las demás sesiones y renueva la cookie de la sesión actual', async () => {
    const { email, accessToken } = await loggedIn();
    const otherSession = cookieValue(refreshCookieOf(await login(email)));
    const response = await updateProfile(accessToken, { password_actual: PASSWORD, password_nueva: NEW_PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body.email).toBe(email);
    expect((await refreshWith(otherSession)).status).toBe(401);
    expect((await refreshWith(cookieValue(refreshCookieOf(response)))).status).toBe(200);
  });

  it('exige la contraseña actual para cambiar el correo', async () => {
    const { user, email, accessToken } = await loggedIn();
    const response = await updateProfile(accessToken, { email: `nuevo-${email}` });
    expect(response.status).toBe(401);
    expect(response.body.error.codigo).toBe('CLAVE_ACTUAL_INCORRECTA');
    expect((await User.findById(user.id).lean()).email).toBe(email);
  });

  it('cambia el correo con la contraseña actual correcta', async () => {
    const { email, accessToken } = await loggedIn();
    const newEmail = `nuevo-${email}`;
    const response = await updateProfile(accessToken, { email: newEmail, password_actual: PASSWORD });
    expect(response.status).toBe(200);
    expect(response.body.email).toBe(newEmail);
  });

  it('responde 409 cuando el correo ya está en uso', async () => {
    const { email: takenEmail } = await createUser();
    const { accessToken } = await loggedIn();
    const response = await updateProfile(accessToken, { email: takenEmail, password_actual: PASSWORD });
    expect(response.status).toBe(409);
  });
});
