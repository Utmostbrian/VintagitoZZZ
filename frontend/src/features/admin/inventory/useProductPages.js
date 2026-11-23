import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAsync } from '@/hooks/useAsync';
import { adminProducts } from '@/services/adminService';

// El wireframe muestra seis prendas por página («Mostrando 1–6 de N productos»).
export const PAGE_SIZE = 6;

/**
 * Página actual de la tabla de prendas. La búsqueda vive en `?q=` para que el buscador de la
 * barra superior lleve directo al resultado; la paginación es por cursor (TRD §4), así que se
 * guarda el cursor de cada página visitada y se vuelve a la primera al cambiar el filtro.
 */
export function useProductPages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [typeSlugs, setTypeSlugs] = useState([]);
  const filterKey = `${query}|${typeSlugs.join(',')}`;
  const [pages, setPages] = useState({ filterKey, cursors: [null] });
  // Se descartan los cursores al cambiar el filtro; si no, volver a un filtro anterior restauraría su página.
  if (pages.filterKey !== filterKey) setPages({ filterKey, cursors: [null] });
  const cursors = pages.filterKey === filterKey ? pages.cursors : [null];
  const cursor = cursors.at(-1);

  const result = useAsync(
    () => adminProducts.list({ q: query, tipo: typeSlugs, limite: PAGE_SIZE, cursor }),
    [filterKey, cursor],
  );

  const search = useCallback(
    (text) => setSearchParams((params) => {
      if (text) params.set('q', text);
      else params.delete('q');
      return params;
    }),
    [setSearchParams],
  );

  const goToPage = (index) => setPages({ filterKey, cursors: cursors.slice(0, index + 1) });
  const goToNextPage = () => setPages({ filterKey, cursors: [...cursors, result.data.siguiente_cursor] });
  const pageIndex = cursors.length - 1;
  // Si se borró la única prenda de una página que no es la primera, esa página deja de existir.
  const reloadAfterDelete = () => (pageIndex > 0 && result.data?.items.length === 1 ? goToPage(pageIndex - 1) : result.reload());

  return { ...result, query, search, typeSlugs, setTypeSlugs, pageIndex, goToPage, goToNextPage, reloadAfterDelete };
}
