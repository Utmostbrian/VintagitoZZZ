import { act, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '@/mocks/server';
import { useProductPages } from './useProductPages';

const archive = { estado: ['disponible', 'reservada', 'vendida'] };
const archiveFromPrice = { ...archive, precio_min: '31' };

/** Retiene las páginas siguientes de GET /api/productos hasta soltarlas, para simular red lenta. */
function holdNextPages() {
  const releases = {};
  const held = (name) => new Promise((resolve) => (releases[name] = resolve));
  const gates = { filtered: held('filtered'), unfiltered: held('unfiltered') };
  server.use(
    http.get('*/api/productos', async ({ request }) => {
      const params = new URL(request.url).searchParams;
      if (params.has('cursor')) await gates[params.has('precio_min') ? 'filtered' : 'unfiltered'];
    }),
  );
  return releases;
}

describe('useProductPages', () => {
  it('ignora la respuesta tardía de «Ver más» de una consulta anterior (RF-05)', async () => {
    const releases = holdNextPages();
    const { result, rerender } = renderHook(({ query }) => useProductPages(query, 'catalogo'), {
      initialProps: { query: archiveFromPrice },
    });
    await waitFor(() => expect(result.current.status).toBe('success'));
    let staleLoad;
    act(() => void (staleLoad = result.current.loadMore()));

    rerender({ query: archive });
    await waitFor(() => expect(result.current.status).toBe('success'));
    let currentLoad;
    act(() => void (currentLoad = result.current.loadMore()));
    expect(result.current.moreStatus).toBe('loading');

    releases.filtered();
    await act(() => staleLoad);
    expect(result.current.moreStatus).toBe('loading');

    releases.unfiltered();
    await act(() => currentLoad);
    const productIds = result.current.items.map((item) => item._id);
    expect(productIds).toHaveLength(result.current.total);
    expect(new Set(productIds).size).toBe(productIds.length);
  });
});
