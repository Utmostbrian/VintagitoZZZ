import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { apiRequest, setAccessToken } from './apiClient';

const EXPIRED_TOKEN = 'token-vencido';
const RENEWED_TOKEN = 'token-renovado';
const PROTECTED_PATH = '/api/admin/prueba-renovacion';

const expiredSession = () => errorResponse(401, 'SESION_VENCIDA', 'El access token venció');

function mockRefresh(respond = () => HttpResponse.json({ access_token: RENEWED_TOKEN })) {
  const counter = { requests: 0 };
  server.use(
    http.post(apiPath('/api/auth/refresh'), () => {
      counter.requests += 1;
      return respond();
    }),
  );
  return counter;
}

// Acepta solo el token renovado, como el Core API cuando el access token anterior ya venció.
function mockProtected(method = 'get', path = PROTECTED_PATH) {
  server.use(
    http[method](apiPath(path), ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${RENEWED_TOKEN}` ? HttpResponse.json({ ok: true }) : expiredSession(),
    ),
  );
}

describe('apiRequest con el access token vencido', () => {
  afterEach(() => setAccessToken(null));

  it('renueva la sesión una vez y repite la petición con el token nuevo', async () => {
    const refresh = mockRefresh();
    mockProtected();
    setAccessToken(EXPIRED_TOKEN);

    await expect(apiRequest(PROTECTED_PATH)).resolves.toEqual({ ok: true });
    expect(refresh.requests).toBe(1);
    await expect(apiRequest(PROTECTED_PATH)).resolves.toEqual({ ok: true });
    expect(refresh.requests).toBe(1);
  });

  it('comparte una sola renovación entre dos 401 concurrentes', async () => {
    const refresh = mockRefresh();
    mockProtected();
    setAccessToken(EXPIRED_TOKEN);

    const results = await Promise.all([apiRequest(PROTECTED_PATH), apiRequest(PROTECTED_PATH)]);

    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(refresh.requests).toBe(1);
  });

  it('propaga el 401 original si la renovación falla', async () => {
    const refresh = mockRefresh(() => errorResponse(401, 'SESION_VENCIDA', 'La cookie de refresh venció'));
    mockProtected();
    setAccessToken(EXPIRED_TOKEN);

    await expect(apiRequest(PROTECTED_PATH)).rejects.toMatchObject({ status: 401, message: 'El access token venció' });
    expect(refresh.requests).toBe(1);
  });

  it('no renueva en las rutas de /api/auth/', async () => {
    const refresh = mockRefresh();
    mockProtected('patch', '/api/auth/perfil');
    setAccessToken(EXPIRED_TOKEN);

    await expect(apiRequest('/api/auth/perfil', { method: 'PATCH', body: {} })).rejects.toMatchObject({ status: 401 });
    expect(refresh.requests).toBe(0);
  });

  it('no renueva si la petición no llevaba access token', async () => {
    const refresh = mockRefresh();
    mockProtected();

    await expect(apiRequest(PROTECTED_PATH)).rejects.toMatchObject({ status: 401 });
    setAccessToken(EXPIRED_TOKEN);
    await expect(apiRequest(PROTECTED_PATH, { anonymous: true })).rejects.toMatchObject({ status: 401 });
    expect(refresh.requests).toBe(0);
  });
});
