import { afterEach, describe, expect, it, vi } from 'vitest';
import { orderAttribution } from './lib/analytics';
import { env } from './lib/env';

// Sin montar la app: el test mira solo lo que main.jsx hace al arrancar, antes de que la SPA navegue.
vi.mock('react-dom/client', () => ({ createRoot: () => ({ render: () => {} }) }));
vi.mock('./App', () => ({ App: () => null }));

describe('arranque de la tienda (main.jsx)', () => {
  afterEach(() => {
    sessionStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('guarda las utm de la URL de entrada para que el pedido las lleve aunque la SPA ya haya navegado (RF-25)', async () => {
    env.apiMock = false;
    window.history.replaceState(null, '', '/nosotros?utm_source=instagram&utm_campaign=primavera');

    await import('./main');
    window.history.replaceState(null, '', '/catalogo');

    expect(orderAttribution()).toEqual({ utm: { source: 'instagram', campaign: 'primavera' } });
  });
});
