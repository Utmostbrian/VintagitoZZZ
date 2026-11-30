import { vi } from 'vitest';

// Valores sintéticos; el timeout corto mantiene rápidos los tests de un GA4 que no responde.
export const GA4_TEST_ENV = { GA4_MEASUREMENT_ID: 'G-TEST', GA4_API_SECRET: 'test-ga4-secret', GA4_TIMEOUT_MS: '50' };

// Responde solo cuando el servicio aborta la petición, como un GA4 que no contesta.
export const hangingFetch = () => vi.fn((url, { signal }) => new Promise((resolve, reject) => {
  signal?.addEventListener('abort', () => reject(signal.reason));
}));
