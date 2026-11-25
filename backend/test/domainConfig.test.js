import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { TEST_ENV } from './setupEnv.js';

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

beforeAll(async () => {
  // GA4 se activa solo en este archivo: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, { GA4_MEASUREMENT_ID: 'G-TEST', GA4_API_SECRET: 'test-ga4-secret' });
  ({ default: WhatsAppService } = await import('../src/services/WhatsAppService.js'));
  ({ default: EventoService } = await import('../src/services/EventoService.js'));
});

afterEach(() => vi.unstubAllGlobals());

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

  it('no envía la compra sin el client_id de GA4 del visitante', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(EventoService.enviarCompra({ ...order, ga_client_id: null })).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
