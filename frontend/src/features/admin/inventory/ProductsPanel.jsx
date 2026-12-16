import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { useIsAdmin } from '@/context/AuthContext';
import { formatPrice } from '@/lib/money';
import { ORDER_ACTIONS, ORDER_STATE_LABELS, orderActionsFor } from './orderActions';
import { formatCell } from '../finance/reportFormat';
import { CategoryFilter } from './CategoryFilter';
import { RetryAlert } from './RetryAlert';
import { MANUAL_STOCK_STATES, canChangeStock } from './stockChange';
import { PAGE_SIZE } from './useProductPages';

// El wireframe del panel llama «Agotado» a la prenda vendida.
const PANEL_STOCK_LABELS = { ...STOCK_LABELS, vendida: 'Agotado' };
const PUBLICATION_LABELS = { borrador: 'Borrador', programada: 'Programada' };
// Anchos sobre la tabla de 1112 px del wireframe. El curador la ve tal cual; el admin suma precio de compra
// y ganancia bruta (TRD §5) repartiendo el mismo ancho. Tailwind solo genera clases escritas enteras.
const WIREFRAME_WIDTHS = {
  product: 'lg:w-[calc(364/1112*100%)]',
  type: 'lg:w-[calc(174/1112*100%)]',
  collection: 'lg:w-[calc(176/1112*100%)]',
  price: 'lg:w-[calc(136/1112*100%)]',
  state: 'lg:w-[calc(134.5/1112*100%)]',
  actions: 'lg:w-[calc(127.5/1112*100%)]',
};
const ADMIN_WIDTHS = {
  product: 'lg:w-[calc(236/1112*100%)]',
  type: 'lg:w-[calc(124/1112*100%)]',
  collection: 'lg:w-[calc(128/1112*100%)]',
  price: 'lg:w-[calc(124/1112*100%)]',
  cost: 'lg:w-[calc(132/1112*100%)]',
  profit: 'lg:w-[calc(124/1112*100%)]',
  state: 'lg:w-[calc(124/1112*100%)]',
  actions: 'lg:w-[calc(120/1112*100%)]',
};
const ACTION_CLASS = 'flex size-11 items-center justify-center rounded-full hover:bg-canvas';
const ORDER_ACTION_CLASS = 'block min-h-11 text-left underline';
const STOCK_BADGE_CLASS = 'inline-block min-w-20 rounded-[5px] bg-canvas px-2 text-center text-xs leading-[25px] font-medium text-ink lg:translate-y-[1.5px]';
// El select conserva la etiqueta del wireframe con puntero fino; al tacto llega a 44 px.
const STOCK_SELECT_CLASS = 'min-h-11 min-w-20 rounded-[5px] bg-canvas px-2 text-xs font-medium text-ink disabled:opacity-60 lg:pointer-fine:min-h-[25px]';
const ROW_ICON_CLASS = 'size-[15px] text-muted lg:translate-y-[2.5px]';
// Caja de 24 px del wireframe; el ::before lleva el área táctil a 44 px de alto.
const PAGE_BUTTON_CLASS =
  "relative min-h-11 min-w-11 rounded-(--radius-badge) px-2 lg:min-h-6 lg:min-w-6 lg:px-1.5 lg:before:absolute lg:before:inset-x-0 lg:before:-inset-y-2.5 lg:before:content-['']";

function SearchForm({ query, onSearch }) {
  const [draft, setDraft] = useState({ query, text: query });
  // Si la barra superior cambia ?q= con la tabla abierta, el campo toma ese valor sin remontarse:
  // remontarlo le quitaba el foco a quien busca con Enter.
  const text = draft.query === query ? draft.text : query;
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
      className="flex min-h-11 flex-1 items-center gap-3 rounded-[6px] bg-canvas px-3 sm:max-w-[380px] lg:mr-3 lg:pointer-fine:min-h-[38px]"
    >
      <Icon name="search" className="size-5 shrink-0 text-muted" />
      <input
        type="search"
        name="q"
        value={text}
        onChange={(event) => setDraft({ query, text: event.target.value })}
        aria-label="Buscar por nombre o SKU"
        placeholder="Buscar por nombre o SKU..."
        className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-strong lg:text-xs"
      />
    </form>
  );
}

function StockState({ product, isAdmin, changingStockId, onStockChange }) {
  if (!isAdmin || !canChangeStock(product)) return <span className={STOCK_BADGE_CLASS}>{PANEL_STOCK_LABELS[product.estado_stock]}</span>;
  return (
    <select
      aria-label={`Estado de ${product.titulo}`}
      value={product.estado_stock}
      disabled={changingStockId === product._id}
      onChange={(event) => onStockChange({ product, target: event.target.value })}
      className={STOCK_SELECT_CLASS}
    >
      {MANUAL_STOCK_STATES.map((state) => (
        <option key={state} value={state}>{PANEL_STOCK_LABELS[state]}</option>
      ))}
    </select>
  );
}

function ProductRow({ product, isAdmin, onEdit, onDelete, onOrderAction, changingStockId, onStockChange }) {
  // Solo el admin recibe el pedido (el PATCH de pedidos es adminOnly); una reserva vencida ya se ve disponible.
  const order = product.estado_stock === 'reservada' ? product.pedido : null;
  return (
    <tr className="border-b border-field lg:h-12 lg:first:h-[50px] lg:first:*:pt-0.5">
      <td className="py-1 pr-4 pl-12">
        <p className="text-[15px] leading-5 font-medium text-ink">{product.titulo}</p>
        <p className="text-[10px] text-muted">{product.sku}</p>
      </td>
      <td className="pr-4 text-ink">{product.tipo_id?.nombre ?? '—'}</td>
      <td className="pr-4">{product.coleccion_id?.nombre ?? '—'}</td>
      <td className="pr-4 whitespace-nowrap">{formatPrice(product.precio)}</td>
      {isAdmin && (
        <>
          <td className="pr-4 whitespace-nowrap">{formatCell(product.costo, 'moneda')}</td>
          <td className="pr-4 whitespace-nowrap">{formatCell(product.ganancia_bruta, 'moneda')}</td>
        </>
      )}
      <td className="pr-4">
        <StockState product={product} isAdmin={isAdmin} changingStockId={changingStockId} onStockChange={onStockChange} />
        {PUBLICATION_LABELS[product.estado_publicacion] && (
          <span className="mt-1 block text-xs text-muted">{PUBLICATION_LABELS[product.estado_publicacion]}</span>
        )}
        {order && (
          <span className="mt-1 block text-xs text-muted">
            Pedido {order.codigo_orden} · {ORDER_STATE_LABELS[order.estado_flujo]}
          </span>
        )}
      </td>
      <td>
        <div className="flex">
          <button type="button" onClick={() => onEdit(product)} aria-label={`Editar ${product.titulo}`} className={ACTION_CLASS}>
            <Icon name="pencil" className={ROW_ICON_CLASS} />
          </button>
          <button type="button" onClick={() => onDelete(product)} aria-label={`Eliminar ${product.titulo}`} className={ACTION_CLASS}>
            <Icon name="trash" className={ROW_ICON_CLASS} />
          </button>
        </div>
        {order && orderActionsFor(order).map((target) => (
          <button key={target} type="button" onClick={() => onOrderAction({ product, target })} aria-label={`${ORDER_ACTIONS[target].label} ${product.titulo}`} className={ORDER_ACTION_CLASS}>
            {ORDER_ACTIONS[target].label}
          </button>
        ))}
      </td>
    </tr>
  );
}

/** Páginas visitadas más la siguiente, como en «‹ Anterior 1 2 3 … 9» del wireframe. */
function Pagination({ pages, page }) {
  const { pageIndex, goToPage, goToNextPage, data, status } = pages;
  const totalPages = Math.max(1, Math.ceil(page.total / PAGE_SIZE));
  const loading = status === 'loading';
  const first = page.total ? pageIndex * PAGE_SIZE + 1 : 0;
  const last = pageIndex * PAGE_SIZE + page.items.length;

  return (
    <nav aria-label="Paginación" className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-muted lg:mt-[13px]">
      <p className="text-[10px] lg:mt-1">
        Mostrando {first}–{last} de {page.total} productos
      </p>
      <div className="flex items-center gap-1 lg:w-[268px]">
        <button type="button" disabled={!pageIndex || loading} onClick={() => goToPage(pageIndex - 1)} className={`${PAGE_BUTTON_CLASS} lg:mr-[26px] lg:px-0 disabled:opacity-50`}>
          ‹ Anterior
        </button>
        {Array.from({ length: pageIndex + 1 }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Página ${index + 1}`}
            aria-current={index === pageIndex ? 'page' : undefined}
            disabled={loading}
            onClick={() => goToPage(index)}
            className={`${PAGE_BUTTON_CLASS} ${index === pageIndex ? 'bg-muted text-paper' : ''}`}
          >
            {index + 1}
          </button>
        ))}
        {data?.siguiente_cursor && (
          <button type="button" aria-label={`Página ${pageIndex + 2}`} disabled={loading} onClick={goToNextPage} className={PAGE_BUTTON_CLASS}>
            {pageIndex + 2}
          </button>
        )}
        {totalPages > pageIndex + 2 && (
          <span>
            <span aria-hidden="true">… </span>
            <span className="sr-only">de </span>
            {totalPages}
          </span>
        )}
      </div>
    </nav>
  );
}

function TableBody({ pages, isAdmin, ...rowActions }) {
  if (!pages.data) return <tbody />;
  if (!pages.data.items.length) {
    return (
      <tbody>
        <tr>
          <td colSpan={Object.keys(isAdmin ? ADMIN_WIDTHS : WIREFRAME_WIDTHS).length} className="py-10 text-center text-muted">
            No hay prendas que coincidan con la búsqueda.
          </td>
        </tr>
      </tbody>
    );
  }
  return (
    <tbody>
      {pages.data.items.map((product) => (
        <ProductRow key={product._id} product={product} isAdmin={isAdmin} {...rowActions} />
      ))}
    </tbody>
  );
}

/** Tarjeta «Productos» del wireframe P-10: búsqueda, filtro por categoría, tabla y paginación. */
export function ProductsPanel({ pages, taxonomies, headingRef, onAdd, ...rowActions }) {
  const isAdmin = useIsAdmin();
  const widths = isAdmin ? ADMIN_WIDTHS : WIREFRAME_WIDTHS;
  return (
    <section aria-labelledby="productos-titulo" className="rounded-(--radius-panel) bg-paper px-5 py-6 lg:py-[13px]">
      <div className="flex flex-wrap items-center gap-4 lg:-mr-0.5 lg:gap-x-2">
        <h2 id="productos-titulo" ref={headingRef} tabIndex={-1} className="mr-auto text-base font-semibold text-strong">
          Productos
        </h2>
        <SearchForm query={pages.query} onSearch={pages.search} />
        <CategoryFilter types={taxonomies.types} selected={pages.typeSlugs} onChange={pages.setTypeSlugs} />
        <button type="button" onClick={onAdd} className="min-h-11 rounded-[6px] bg-ink px-3 text-sm text-paper hover:bg-strong lg:w-32 lg:pointer-fine:min-h-10 lg:px-0 lg:text-xs">
          + Añadir producto
        </button>
      </div>

      {pages.status === 'error' && (
        <RetryAlert message={`No se pudo cargar el inventario: ${pages.error.message}`} onRetry={pages.reload} className="mt-4" />
      )}

      <div className="mt-4 overflow-x-auto lg:mt-[13px]">
        <table aria-labelledby="productos-titulo" aria-busy={pages.status === 'loading'} className={`w-full ${isAdmin ? 'min-w-[1040px]' : 'min-w-[760px]'} lg:table-fixed text-left text-sm lg:text-xs`}>
          <thead className="text-xs text-strong uppercase lg:text-[10px]">
            <tr className="bg-canvas">
              <th scope="col" className={`${widths.product} rounded-l-[4px] py-2 pr-4 pl-12 font-medium`}>Producto</th>
              <th scope="col" className={`${widths.type} pr-4 font-medium`}>Categoría</th>
              <th scope="col" className={`${widths.collection} pr-4 font-medium`}>Colección</th>
              <th scope="col" className={`${widths.price} pr-4 font-medium`}>Precio de venta</th>
              {isAdmin && (
                <>
                  <th scope="col" className={`${widths.cost} pr-4 font-medium`}>Precio de compra</th>
                  <th scope="col" className={`${widths.profit} pr-4 font-medium`}>Ganancia bruta</th>
                </>
              )}
              <th scope="col" className={`${widths.state} pl-5 font-medium`}>Estado</th>
              <th scope="col" className={`${widths.actions} rounded-r-[4px] pl-5 font-medium`}>Acciones</th>
            </tr>
          </thead>
          <TableBody pages={pages} isAdmin={isAdmin} {...rowActions} />
        </table>
      </div>
      {pages.data && <Pagination pages={pages} page={pages.data} />}
    </section>
  );
}
