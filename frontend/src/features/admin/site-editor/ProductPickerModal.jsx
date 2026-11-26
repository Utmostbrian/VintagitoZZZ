import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { listGarmentTypes, listProducts, listStyles } from '@/services/productService';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { PAGE_GAP, visiblePages } from './visiblePages';

const PAGE_SIZE = 6;
const SEARCH_DELAY_MS = 300;
// Caja de 28 px del wireframe con mouse en escritorio; en pantallas táctiles, 44 px (RNF-04).
const PAGE_BUTTON_CLASS = 'min-h-11 min-w-11 px-1 lg:pointer-fine:min-h-7 lg:pointer-fine:min-w-7';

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

/**
 * La API pagina con cursor: para saltar a una página se avanza desde el último cursor conocido.
 * Los cursores se guardan por búsqueda, así volver a una página ya vista cuesta una sola petición.
 */
function usePagedProducts(search, page) {
  const known = useRef({ search, cursors: [undefined] });
  return useAsync(async () => {
    if (known.current.search !== search) known.current = { search, cursors: [undefined] };
    const { cursors } = known.current;
    for (let index = Math.min(page, cursors.length - 1); ; index += 1) {
      const result = await listProducts({ q: search || undefined, limite: PAGE_SIZE, cursor: cursors[index] });
      cursors[index + 1] = result.siguiente_cursor;
      if (index === page || !result.siguiente_cursor) return { ...result, page: index + 1 };
    }
  }, [search, page]);
}

function ProductRow({ product, names, selected, onSelect }) {
  return (
    // El wireframe pega el nombre arriba de la fila y deja el resto de las celdas 1 px bajo el centro.
    <tr className="h-12 border-b border-field [&>td+td]:pt-0.5 [&>td+td]:text-xs">
      <td className="pt-1 pr-4 pl-7 align-top">
        <p className="truncate">{product.titulo}</p>
        <p className="mt-0.5 text-[0.625rem] text-line">{product.sku}</p>
      </td>
      <td className="pr-4">{names.types.get(product.tipo_id)}</td>
      <td className="pr-4">{names.collections.get(product.coleccion_id)}</td>
      <td className="pr-4 whitespace-nowrap">{formatPrice(product.precio)}</td>
      <td className="text-center">
        <span className="inline-flex h-6.25 w-20 items-center justify-center rounded-[5px] bg-canvas pt-0.5">{STOCK_LABELS[product.estado_stock]}</span>
      </td>
      <td className="text-center">
        {/* Un producto ya destacado se ve relleno, como la fila elegida del wireframe, y no se repite. El radio del
            wireframe le gana al de 12 px común a los botones. */}
        <button
          type="button"
          disabled={selected}
          onClick={() => onSelect(product)}
          className="min-h-11 w-20 rounded-[4.5px]! border border-ink pt-0.5 hover:bg-ink hover:text-paper disabled:bg-ink disabled:text-paper lg:pointer-fine:min-h-6.25"
        >
          Seleccionar
        </button>
      </td>
    </tr>
  );
}

function Pager({ page, pageCount, onChange }) {
  return (
    <nav aria-label="Páginas de productos" className="flex items-center gap-1.5">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className={PAGE_BUTTON_CLASS}>
        ‹ Anterior
      </button>
      {visiblePages(page, pageCount).map((item, index) =>
        item === PAGE_GAP ? (
          <span key={`gap-${index}`} aria-hidden="true">
            {PAGE_GAP}
          </span>
        ) : item === page ? (
          <span key={item} aria-current="page" className="flex size-7 items-center justify-center rounded-(--radius-badge) bg-muted text-paper">
            {item}
          </span>
        ) : (
          <button key={item} type="button" onClick={() => onChange(item)} className={PAGE_BUTTON_CLASS}>
            {item}
          </button>
        ),
      )}
    </nav>
  );
}

/** «Seleccionar producto destacado» (RF-06): búsqueda por nombre o SKU con páginas numeradas. */
export function ProductPickerModal({ selectedIds, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(query.trim());
  const names = useTaxonomyNames();
  const { status, data } = usePagedProducts(search, page - 1);

  // El pie se queda mientras carga la página siguiente, con el rango de la que está a la vista.
  const firstShown = ((data?.page ?? 1) - 1) * PAGE_SIZE + 1;
  const lastShown = firstShown + (data?.items.length ?? 0) - 1;

  return (
    <Modal
      open
      onClose={onClose}
      title="Seleccionar producto destacado"
      hideClose
      className="relative"
      classNames={{
        frame: `max-w-[1015px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:212.5px] lg:[--dialog-right:212.5px] lg:[--dialog-top:calc((var(--viewport-height)_-_var(--dialog-height))/2)] lg:[--dialog-height:441px]`,
        box: 'sm:rounded-[13.5px]',
        title: 'px-4 pt-5 text-lg leading-none font-bold sm:pl-4.25',
      }}
    >
      <div className="px-4 pb-2.75 sm:pr-5.75 sm:pl-4.25">
        <label className="mt-4 flex h-11 w-full items-center gap-1 rounded-md bg-canvas px-4 focus-within:outline-3 focus-within:outline-ink sm:absolute sm:top-2.75 sm:right-5.75 sm:mt-0 sm:w-95 lg:pointer-fine:h-9.5">
          <Icon name="search" className="size-5 text-line" />
          <span className="sr-only">Buscar por nombre o SKU</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nombre o SKU…"
            className="size-full bg-transparent pt-1 text-[0.9rem] focus:outline-none"
          />
        </label>

        <div className="mt-6.25 overflow-x-auto">
          <table className="w-full min-w-[720px] table-fixed text-left text-sm">
            <thead className="text-[0.625rem] text-strong uppercase">
              <tr className="h-8.5 border-b-2 border-paper bg-canvas [&>th:first-child]:rounded-l-(--radius-badge) [&>th:last-child]:rounded-r-(--radius-badge)">
                <th className="w-[35.4%] pl-7 font-normal">Producto</th>
                <th className="w-[14%] font-normal">Categoría</th>
                <th className="w-[14.2%] font-normal">Colección</th>
                <th className="w-[10.2%] font-normal">Precio</th>
                <th className="w-[10.9%] text-center font-normal">Estado</th>
                <th className="w-[15.3%] text-center font-normal">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {status === 'success' &&
                data.items.map((product) => (
                  <ProductRow key={product._id} product={product} names={names} selected={selectedIds.includes(product._id)} onSelect={onSelect} />
                ))}
            </tbody>
          </table>
          {status === 'loading' && <p className="py-4 text-muted">Cargando productos…</p>}
          {status === 'error' && (
            <p role="alert" className="py-4">
              No pudimos cargar los productos.
            </p>
          )}
          {status === 'success' && data.items.length === 0 && <p className="py-4">No hay productos que coincidan con la búsqueda.</p>}
        </div>

        {data?.total > 0 && (
          <div className="mt-2.75 flex flex-wrap items-center justify-between gap-3 text-[0.6875rem] text-muted">
            <p className="mt-1.5">{`Mostrando ${firstShown}–${lastShown} de ${data.total} productos`}</p>
            <Pager page={page} pageCount={Math.ceil(data.total / PAGE_SIZE)} onChange={setPage} />
          </div>
        )}
      </div>
    </Modal>
  );
}
