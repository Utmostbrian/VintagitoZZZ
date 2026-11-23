import { useCallback, useEffect, useRef, useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { listProducts } from '@/services/productService';

/**
 * Listado paginado por cursor de GET /api/productos (TRD §4). La primera página se recarga
 * cuando cambian los filtros; `loadMore` (al llegar al final de la grilla) agrega la siguiente sin perder las anteriores.
 * Cada página mostrada registra view_item_list (RF-25).
 */
export function useProductPages(query, listName) {
  const queryKey = JSON.stringify(query);
  const firstPage = useAsync(() => listProducts(JSON.parse(queryKey)), [queryKey]);
  const [extraPages, setExtraPages] = useState({ key: null, pages: [] });
  const [more, setMore] = useState({ key: null, status: 'idle' });
  const moreStatus = more.key === queryKey ? more.status : 'idle';
  const latestRequest = useRef(0);

  const pages = [firstPage.data, ...(extraPages.key === queryKey ? extraPages.pages : [])].filter(Boolean);
  const items = firstPage.status === 'success' ? pages.flatMap((page) => page.items) : [];
  const nextCursor = firstPage.status === 'success' ? pages.at(-1).siguiente_cursor : null;

  useEffect(() => {
    if (firstPage.status !== 'success') return;
    track(EVENT_NAMES.viewItemList, { lista: listName, product_ids: firstPage.data.items.map((item) => item._id) });
  }, [firstPage.status, firstPage.data, listName]);

  const loadMore = useCallback(async () => {
    // `more` guarda una sola carga: la respuesta tardía de una consulta anterior no debe pisarla,
    // o reactivaría la carga con la vigente en vuelo y una segunda llamada duplicaría la página.
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current;
    setMore({ key: queryKey, status: 'loading' });
    try {
      const page = await listProducts({ ...JSON.parse(queryKey), cursor: nextCursor });
      if (!isLatest()) return;
      setExtraPages((current) => ({ key: queryKey, pages: [...(current.key === queryKey ? current.pages : []), page] }));
      track(EVENT_NAMES.viewItemList, { lista: listName, product_ids: page.items.map((item) => item._id) });
      setMore({ key: queryKey, status: 'idle' });
    } catch {
      if (isLatest()) setMore({ key: queryKey, status: 'error' });
    }
  }, [queryKey, nextCursor, listName]);

  return {
    status: firstPage.status,
    items,
    total: firstPage.data?.total ?? 0,
    hasMore: Boolean(nextCursor),
    moreStatus,
    loadMore,
    reload: firstPage.reload,
  };
}
