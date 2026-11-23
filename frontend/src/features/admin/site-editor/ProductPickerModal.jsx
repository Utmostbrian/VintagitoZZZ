import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { listGarmentTypes, listProducts, listStyles } from '@/services/productService';

const PAGE_SIZE = 6;
const SEARCH_DELAY_MS = 300;

const namesById = (items) => new Map(items.map((item) => [item._id, item.nombre]));

function useTaxonomyNames() {
  const { data } = useAsync(() => Promise.all([listGarmentTypes(), listStyles()]), []);
  return useMemo(() => {
    const [types = [], styles = []] = data ?? [];
    return { types: namesById(types), collections: namesById(styles.flatMap((style) => style.colecciones)) };
  }, [data]);
}

function useDebouncedValue(value) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

function ProductRow({ product, names, selected, onSelect }) {
  return (
    <tr className="border-b border-receipt">
      <td className="py-2 pr-4 pl-4 sm:pl-7">
        <p>{product.titulo}</p>
        <p className="text-xs text-line">{product.sku}</p>
      </td>
      <td className="pr-4">{names.types.get(product.tipo_id)}</td>
      <td className="pr-4">{names.collections.get(product.coleccion_id)}</td>
      <td className="pr-4 whitespace-nowrap">{formatPrice(product.precio)}</td>
      <td className="pr-4 text-center">
        <span className="inline-block rounded-(--radius-badge) bg-canvas px-2 py-1">{STOCK_LABELS[product.estado_stock]}</span>
      </td>
      <td className="pr-4 text-center">
        <button
          type="button"
          disabled={selected}
          onClick={() => onSelect(product)}
          className="min-h-11 rounded-(--radius-badge) border border-ink px-2 hover:bg-ink hover:text-paper disabled:border-line disabled:text-line disabled:hover:bg-transparent"
        >
          {selected ? 'Seleccionado' : 'Seleccionar'}
        </button>
      </td>
    </tr>
  );
}

/** «Seleccionar producto destacado» (RF-06): búsqueda por nombre o SKU, paginada con cursor. */
export function ProductPickerModal({ selectedIds, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [cursors, setCursors] = useState([]);
  const search = useDebouncedValue(query.trim());
  const cursor = cursors.at(-1);
  const names = useTaxonomyNames();
  const { status, data, reload } = useAsync(() => listProducts({ q: search || undefined, limite: PAGE_SIZE, cursor }), [search, cursor]);

  const firstShown = cursors.length * PAGE_SIZE + 1;
  const lastShown = firstShown + (data?.items.length ?? 0) - 1;

  return (
    <Modal open onClose={onClose} title="Seleccionar producto destacado" size="lg">
      <div className="px-4 pt-4 pb-6 sm:px-6">
        <label className="flex min-h-11 items-center gap-3 rounded-(--radius-panel) bg-canvas px-4 sm:ml-auto sm:max-w-sm">
          <Icon name="search" className="size-5 text-line" />
          <span className="sr-only">Buscar por nombre o SKU</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursors([]);
            }}
            placeholder="Buscar por nombre o SKU…"
            className="min-h-11 w-full bg-transparent text-sm outline-none"
          />
        </label>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-canvas text-xs text-strong uppercase">
              <tr>
                <th className="py-3 pl-4 font-normal sm:pl-7">Producto</th>
                <th className="font-normal">Categoría</th>
                <th className="font-normal">Colección</th>
                <th className="font-normal">Precio</th>
                <th className="text-center font-normal">Estado</th>
                <th className="text-center font-normal">Acciones</th>
              </tr>
            </thead>
            <tbody aria-busy={status === 'loading'}>
              {status === 'success' &&
                data.items.map((product) => (
                  <ProductRow key={product._id} product={product} names={names} selected={selectedIds.includes(product._id)} onSelect={onSelect} />
                ))}
            </tbody>
          </table>
          {status === 'loading' && <Skeleton className="mt-2 h-64 w-full" />}
          {status === 'error' && (
            <p role="alert" className="py-6 text-center">
              No pudimos cargar los productos.{' '}
              <button type="button" onClick={reload} className="min-h-11 underline">
                Reintentar
              </button>
            </p>
          )}
          {status === 'success' && data.items.length === 0 && <p className="py-6 text-center">No hay productos que coincidan con la búsqueda.</p>}
        </div>

        {status === 'success' && data.total > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-line">
            <p>{`Mostrando ${firstShown}–${lastShown} de ${data.total} productos`}</p>
            <nav aria-label="Páginas de productos" className="flex items-center gap-2">
              <button type="button" disabled={!cursors.length} onClick={() => setCursors(cursors.slice(0, -1))} className="min-h-11 px-2 disabled:opacity-50">
                ‹ Anterior
              </button>
              <span aria-current="page" className="flex size-7 items-center justify-center rounded-(--radius-badge) bg-line text-paper">
                {cursors.length + 1}
              </span>
              <button
                type="button"
                disabled={!data.siguiente_cursor}
                onClick={() => setCursors([...cursors, data.siguiente_cursor])}
                className="min-h-11 px-2 disabled:opacity-50"
              >
                Siguiente ›
              </button>
            </nav>
          </div>
        )}
      </div>
    </Modal>
  );
}
