import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEST_ENV } from './setupEnv.js';

const GA4_TEST_ENV = { GA4_MEASUREMENT_ID: 'G-TEST', GA4_API_SECRET: 'test-ga4-secret', GA4_TIMEOUT_MS: '50' };
const CUSTOMER = { nombre: 'Ana Sintética', telefono: '59170000009' };

const order = {
  codigo_orden: 'VZ-0001',
  total: 120,
  ga_client_id: '1234.5678',
  items: [
    { sku: 'SKU-1', titulo: 'Chaqueta', talla: 'M', precio_unitario: 80 },
    { sku: 'SKU-2', titulo: 'Bufanda', talla: null, precio_unitario: 40 },
  ],
};

let WhatsAppService;
let EventoService;
let logger;

beforeAll(async () => {
  // GA4 se activa solo en este archivo: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, GA4_TEST_ENV);
  ({ default: WhatsAppService } = await import('../src/services/WhatsAppService.js'));
  ({ default: EventoService } = await import('../src/services/EventoService.js'));
  ({ default: logger } = await import('../src/config/logger.js'));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Responde solo cuando el servicio aborta la petición, como un GA4 que no contesta.
const hangingFetch = () => vi.fn((url, { signal }) => new Promise((resolve, reject) => {
  signal?.addEventListener('abort', () => reject(signal.reason));
}));

describe('WhatsAppService', () => {
  it('arma el enlace con el número configurado y omite la talla que no existe', () => {
    const link = new URL(WhatsAppService.construirEnlace(order, 'Ana'));

    expect(link.pathname).toBe(`/${TEST_ENV.WHATSAPP_BUSINESS_PHONE}`);
    expect(link.searchParams.get('text')).toBe('Hola, soy Ana. Pedido VZ-0001: Chaqueta (M), Bufanda. Total: 120.');
  });

  it('no inventa un nombre de cliente', () => {
    expect(WhatsAppService.construirTextoMensaje(order)).toMatch(/^Hola\. Pedido VZ-0001/);
  });
});

describe('EventoService.enviarCompra', () => {
  it('envía la compra a GA4 con la moneda configurada', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(EventoService.enviarCompra(order)).resolves.toBe(true);

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.client_id).toBe(order.ga_client_id);
    expect(body.events[0].params.currency).toBe(TEST_ENV.CURRENCY_CODE);
  });

  it('envía transaction_id, value e items al endpoint mp/collect del measurement_id configurado', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await EventoService.enviarCompra(order);

    const [url, init] = fetchMock.mock.calls[0];
    const endpoint = new URL(url);
    expect(`${endpoint.origin}${endpoint.pathname}`).toBe('https://www.google-analytics.com/mp/collect');
    expect(endpoint.searchParams.get('measurement_id')).toBe(GA4_TEST_ENV.GA4_MEASUREMENT_ID);
    expect(endpoint.searchParams.get('api_secret')).toBe(GA4_TEST_ENV.GA4_API_SECRET);
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init.body).events).toEqual([{
      name: 'purchase',
      params: {
        transaction_id: order.codigo_orden,
        value: order.total,
        currency: TEST_ENV.CURRENCY_CODE,
        items: [
          { item_id: 'SKU-1', item_name: 'Chaqueta', price: 80, quantity: 1 },
          { item_id: 'SKU-2', item_name: 'Bufanda', price: 40, quantity: 1 },
        ],
      },
    }]);
  });

  it('no manda el nombre ni el teléfono del cliente aunque el pedido los traiga', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    const orderWithCustomer = {
      ...order,
      cliente_id: { _id: 'cliente-sintetico', ...CUSTOMER },
      cliente: CUSTOMER,
      mensaje_whatsapp: `Hola, soy ${CUSTOMER.nombre}`,
    };

    await EventoService.enviarCompra(orderWithCustomer);

    const body = fetchMock.mock.calls[0][1].body;
    expect(body).not.toContain(CUSTOMER.nombre);
    expect(body).not.toContain(CUSTOMER.telefono);
  });

  it('registra el estado y devuelve false si GA4 responde con error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    const warn = vi.spyOn(logger, 'warn');

    await expect(EventoService.enviarCompra(order)).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.objectContaining({ status: 500 }), expect.any(String));
  });

  it('corta la espera a GA4 al vencer GA4_TIMEOUT_MS y lo registra', async () => {
    vi.stubGlobal('fetch', hangingFetch());
    const warn = vi.spyOn(logger, 'warn');

    await expect(EventoService.enviarCompra(order)).resolves.toBe(false);
    expect(warn).toHaveBeenCalledOnce();
  }, 1_000);

  it('no escribe el api_secret en el log cuando falla la red', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    const warn = vi.spyOn(logger, 'warn');

    await expect(EventoService.enviarCompra(order)).resolves.toBe(false);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(GA4_TEST_ENV.GA4_API_SECRET);
  });

  it('no envía la compra sin el client_id de GA4 del visitante', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(EventoService.enviarCompra({ ...order, ga_client_id: null })).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
