import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { refreshSession } from './authService';

function countRefreshRequests(respond) {
  const counter = { requests: 0 };
  server.use(
    http.post(apiPath('/api/auth/refresh'), () => {
      counter.requests += 1;
      return respond(counter.requests);
    }),
  );
  return counter;
}

describe('refreshSession', () => {
  it('comparte una sola petición entre llamadas concurrentes y vuelve a pedir al terminar', async () => {
    const counter = countRefreshRequests((requestNumber) => HttpResponse.json({ access_token: `token-${requestNumber}` }));
    const [first, second] = await Promise.all([refreshSession(), refreshSession()]);
    expect(counter.requests).toBe(1);
    expect(second).toEqual(first);
    await refreshSession();
    expect(counter.requests).toBe(2);
  });

  it('libera la petición en vuelo también cuando falla', async () => {
    const counter = countRefreshRequests(() => errorResponse(401, 'SESION_VENCIDA', 'La sesión venció'));
    await Promise.all([
      expect(refreshSession()).rejects.toMatchObject({ status: 401 }),
      expect(refreshSession()).rejects.toMatchObject({ status: 401 }),
    ]);
    await expect(refreshSession()).rejects.toMatchObject({ status: 401 });
    expect(counter.requests).toBe(2);
  });
});
