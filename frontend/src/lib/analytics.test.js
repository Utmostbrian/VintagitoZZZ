import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { setAccessToken } from '@/services/apiClient';
import { apiPath } from '@/mocks/http';
import { server } from '@/mocks/server';
import { EVENT_NAMES, track } from './analytics';

function captureEventRequest() {
  return new Promise((resolve) => {
    server.use(
      http.post(apiPath('/api/eventos'), async ({ request }) => {
        resolve({ request, body: await request.json() });
        return new HttpResponse(null, { status: 204 });
      }),
    );
  });
}

describe('track (RF-25, RNF-07)', () => {
  it('envía el evento propio sin aviso de cookies previo, sin cookies y sin identificar al visitante', async () => {
    setAccessToken('token-de-una-sesion-del-panel');
    const captured = captureEventRequest();

    track(EVENT_NAMES.viewItem, { product_id: 'prd-1' });

    const { request, body } = await captured;
    setAccessToken(null);
    expect(body).toEqual({ tipo: 'view_item', product_id: 'prd-1' });
    expect(request.credentials).toBe('omit');
    expect(request.headers.get('authorization')).toBeNull();
  });
});
