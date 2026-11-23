import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { setAccessToken } from '@/services/apiClient';
import { EVENT_NAMES, track } from './analytics';

describe('track', () => {
  afterEach(() => {
    setAccessToken(null);
    vi.restoreAllMocks();
  });

  it('registra el evento propio sin aviso de cookies previo', async () => {
    track(EVENT_NAMES.viewItem, { product_id: 'prd-1' });

    await waitFor(() => expect(db.events).toHaveLength(1));
    expect(db.events[0]).toMatchObject({ tipo: EVENT_NAMES.viewItem, product_id: 'prd-1' });
  });

  it('envía el evento sin cookies ni token aunque haya una sesión abierta', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    setAccessToken('token-de-prueba');

    track(EVENT_NAMES.addToCart, { product_id: 'prd-2' });

    await waitFor(() => expect(db.events).toHaveLength(1));
    const [, init] = fetchSpy.mock.calls[0];
    expect(init.credentials).toBe('omit');
    expect(init.headers).not.toHaveProperty('Authorization');
  });
});
