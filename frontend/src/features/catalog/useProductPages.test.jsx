import { act, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { server } from '@/mocks/server';
import { acceptGa4, gaCalls, resetGa4 } from '@/test/ga4';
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

  describe('con el aviso de cookies aceptado', () => {
    afterEach(resetGa4);

    it('registra view_item_list de la página que carga «Ver más» con sus prendas (RF-25)', async () => {
      acceptGa4();
      const { result } = renderHook(() => useProductPages(archive, 'catalogo'));
      await waitFor(() => expect(result.current.status).toBe('success'));
      const firstPageSize = result.current.items.length;
      const listEvents = () => gaCalls().filter(([command, name]) => command === 'event' && name === 'view_item_list');
      expect(listEvents()).toHaveLength(1);

      await act(() => result.current.loadMore());

      const [, loaded] = listEvents();
      const loadedItems = result.current.items.slice(firstPageSize);
      expect(loadedItems.length).toBeGreaterThan(0);
      expect(loaded[2]).toMatchObject({ item_list_name: 'catalogo' });
      expect(loaded[2].items.map((item) => item.item_id)).toEqual(loadedItems.map((item) => item.sku));
    });
  });
});
