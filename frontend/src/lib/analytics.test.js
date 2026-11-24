import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccessToken } from '@/services/apiClient';
import { apiPath } from '@/mocks/http';
import { server } from '@/mocks/server';
import { EVENT_NAMES, hasAnsweredCookieNotice, saveCookieDecision, startAnalyticsIfAccepted, track } from './analytics';
import { env } from './env';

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

const GA4_TEST_ID = 'G-TEST000000';
const gtagScripts = () => document.head.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]');

describe('Google Analytics 4 con el aviso de cookies (TRD §5, RNF-07)', () => {
  beforeEach(() => {
    env.ga4MeasurementId = GA4_TEST_ID;
    server.use(http.post(apiPath('/api/eventos'), () => new HttpResponse(null, { status: 204 })));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    env.ga4MeasurementId = '';
    gtagScripts().forEach((script) => script.remove());
    delete window.gtag;
    delete window.dataLayer;
  });

  it('carga gtag.js con el ID del entorno solo después de aceptar', () => {
    expect(hasAnsweredCookieNotice()).toBe(false);
    saveCookieDecision(true);
    expect(hasAnsweredCookieNotice()).toBe(true);
    expect([...gtagScripts()].map((script) => script.src)).toEqual([`https://www.googletagmanager.com/gtag/js?id=${GA4_TEST_ID}`]);
    expect(window.dataLayer.map((call) => [...call])).toContainEqual(['config', GA4_TEST_ID]);
  });

  it('al rechazar no carga nada', () => {
    saveCookieDecision(false);
    expect(hasAnsweredCookieNotice()).toBe(true);
    expect(gtagScripts()).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
  });

  it('sin ID de medición no carga nada aunque se acepte', () => {
    env.ga4MeasurementId = '';
    saveCookieDecision(true);
    expect(gtagScripts()).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
  });

  it('en una visita nueva con la aceptación guardada carga GA4 una sola vez', () => {
    saveCookieDecision(true);
    startAnalyticsIfAccepted();
    startAnalyticsIfAccepted();
    expect(gtagScripts()).toHaveLength(1);
  });

  it('manda los eventos a GA4 solo con la aceptación guardada', () => {
    track(EVENT_NAMES.viewItem, { product_id: 'prd-1' });
    expect(window.gtag).toBeUndefined();
    saveCookieDecision(true);
    track(EVENT_NAMES.viewItem, { product_id: 'prd-1' });
    expect(window.dataLayer.map((call) => [...call])).toContainEqual(['event', 'view_item', { product_id: 'prd-1' }]);
  });

  it('sin localStorage el aviso no se rompe y GA4 queda apagado', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(() => saveCookieDecision(false)).not.toThrow();
    expect(hasAnsweredCookieNotice()).toBe(false);
    startAnalyticsIfAccepted();
    expect(gtagScripts()).toHaveLength(0);
  });
});
