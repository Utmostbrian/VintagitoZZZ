import { MAX_TRACKING_FIELD_LENGTH } from '@vintagitozzz/database/constants';
import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAccessToken } from '@/services/apiClient';
import { apiPath } from '@/mocks/http';
import { server } from '@/mocks/server';
import {
  captureEntryCampaign,
  EVENT_NAMES,
  hasAnsweredCookieNotice,
  orderAttribution,
  saveCookieDecision,
  startAnalyticsIfAccepted,
  track,
} from './analytics';
import { blockBrowserStorage } from '@/test/blockedStorage';
import { answerClientIdRequest, gaCalls, gaEvent, GA4_TEST_ID, gtagScripts, resetGa4 } from '@/test/ga4';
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

    track(EVENT_NAMES.viewItem, { product: { _id: 'prd-1', titulo: 'Prenda sintética', precio: 10 } });

    const { request, body } = await captured;
    setAccessToken(null);
    expect(body).toEqual({ tipo: 'view_item', product_id: 'prd-1' });
    expect(request.credentials).toBe('omit');
    expect(request.headers.get('authorization')).toBeNull();
  });
});

describe('Google Analytics 4 con el aviso de cookies (TRD §5, RNF-07)', () => {
  beforeEach(() => {
    env.ga4MeasurementId = GA4_TEST_ID;
    server.use(http.post(apiPath('/api/eventos'), () => new HttpResponse(null, { status: 204 })));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetGa4();
  });

  it('carga gtag.js con el ID del entorno solo después de aceptar', () => {
    expect(hasAnsweredCookieNotice()).toBe(false);
    saveCookieDecision(true);
    expect(hasAnsweredCookieNotice()).toBe(true);
    expect([...gtagScripts()].map((script) => script.src)).toEqual([`https://www.googletagmanager.com/gtag/js?id=${GA4_TEST_ID}`]);
    expect(gaCalls()).toContainEqual(['config', GA4_TEST_ID]);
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
    const product = { _id: 'prd-1', titulo: 'Prenda sintética', precio: 10 };
    track(EVENT_NAMES.viewItem, { product });
    expect(window.gtag).toBeUndefined();
    saveCookieDecision(true);
    track(EVENT_NAMES.viewItem, { product });
    expect(gaCalls()).toContainEqual(['event', 'view_item', expect.objectContaining({ value: 10 })]);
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

const PRODUCT = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', sku: 'VTZ-9001', titulo: 'Solera sintética', precio: 45 };
const OTHER_PRODUCT = { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', sku: 'VTZ-9002', titulo: 'Chompa sintética', precio: 30 };

describe('GA4 con Consent Mode v2, client_id y eventos ecommerce (RF-25, RNF-07)', () => {
  let ownEvents;

  beforeEach(() => {
    env.ga4MeasurementId = GA4_TEST_ID;
    ownEvents = [];
    server.use(
      http.post(apiPath('/api/eventos'), async ({ request }) => {
        ownEvents.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
  });

  afterEach(() => {
    resetGa4();
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('declara el consentimiento por defecto denegado y solo concede analytics_storage antes de config', () => {
    saveCookieDecision(true);
    const commands = gaCalls().map(([command]) => command);
    expect(gaCalls()[0]).toEqual([
      'consent',
      'default',
      { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' },
    ]);
    expect(gaCalls()).toContainEqual(['consent', 'update', { analytics_storage: 'granted' }]);
    expect(commands.lastIndexOf('consent')).toBeLessThan(commands.indexOf('config'));
  });

  it('guarda el client_id de GA4 al aceptar y lo adjunta al pedido', () => {
    saveCookieDecision(true);
    expect(orderAttribution()).toEqual({});
    answerClientIdRequest('123456789.987654321');
    expect(orderAttribution()).toEqual({ ga_client_id: '123456789.987654321' });
  });

  it('sin aceptación el pedido no lleva client_id aunque haya uno guardado de antes', () => {
    saveCookieDecision(true);
    answerClientIdRequest('123456789.987654321');
    saveCookieDecision(false);
    expect(orderAttribution()).toEqual({});
  });

  it('view_item manda a GA4 el SKU como item_id, igual que la compra del Core API, y al registro propio solo tipo y product_id', async () => {
    saveCookieDecision(true);
    track(EVENT_NAMES.viewItem, { product: PRODUCT });
    expect(gaEvent('view_item')).toEqual({
      currency: env.currencyCode,
      value: 45,
      items: [{ item_id: PRODUCT.sku, item_name: PRODUCT.titulo, price: 45 }],
    });
    await waitFor(() => expect(ownEvents).toEqual([{ tipo: 'view_item', product_id: PRODUCT._id }]));
  });

  it('view_item_list y select_item llevan el nombre de la lista y la posición elegida', () => {
    saveCookieDecision(true);
    track(EVENT_NAMES.viewItemList, { products: [PRODUCT, OTHER_PRODUCT], listName: 'catalogo' });
    track(EVENT_NAMES.selectItem, { product: OTHER_PRODUCT, listName: 'catalogo', position: 2 });
    expect(gaEvent('view_item_list')).toMatchObject({
      item_list_name: 'catalogo',
      value: 75,
      items: [{ item_id: PRODUCT.sku }, { item_id: OTHER_PRODUCT.sku }],
    });
    expect(gaEvent('select_item')).toMatchObject({
      item_list_name: 'catalogo',
      items: [{ item_id: OTHER_PRODUCT.sku, item_list_name: 'catalogo', index: 2 }],
    });
  });

  it('las UTM de la entrada viajan en los eventos y en el pedido aunque la URL ya no las tenga', async () => {
    window.history.replaceState(null, '', '/?utm_source=instagram&utm_medium=social&utm_campaign=primavera');
    saveCookieDecision(true);
    track(EVENT_NAMES.addToCart, { product: PRODUCT });
    window.history.replaceState(null, '', '/carrito');
    track(EVENT_NAMES.beginCheckout, { products: [PRODUCT] });

    const campaign = { source: 'instagram', medium: 'social', campaign: 'primavera' };
    expect(gaEvent('begin_checkout')).toMatchObject({ campaign_source: 'instagram', campaign_medium: 'social', campaign_name: 'primavera' });
    await waitFor(() => expect(ownEvents.map((event) => event.utm)).toEqual([campaign, campaign]));
    expect(orderAttribution()).toEqual({ utm: campaign });
  });

  it('recorta una UTM más larga que el tope del servidor para no rechazar el pedido', () => {
    window.history.replaceState(null, '', `/?utm_source=${'x'.repeat(MAX_TRACKING_FIELD_LENGTH + 20)}`);
    expect(orderAttribution().utm.source).toHaveLength(MAX_TRACKING_FIELD_LENGTH);
  });
});

describe('con el almacenamiento del navegador bloqueado (cookies bloqueadas en Chrome o Brave)', () => {
  beforeEach(() => {
    server.use(http.post(apiPath('/api/eventos'), () => new HttpResponse(null, { status: 204 })));
    blockBrowserStorage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('el arranque, el aviso, los eventos y el pedido siguen funcionando con GA4 apagado', () => {
    window.history.replaceState(null, '', '/?utm_source=instagram');
    expect(() => captureEntryCampaign()).not.toThrow();
    expect(hasAnsweredCookieNotice()).toBe(false);
    expect(() => saveCookieDecision(true)).not.toThrow();
    expect(() => track(EVENT_NAMES.viewItem, { product: PRODUCT })).not.toThrow();
    expect(orderAttribution()).toEqual({ utm: { source: 'instagram' } });
    expect(gtagScripts()).toHaveLength(0);
  });
});
