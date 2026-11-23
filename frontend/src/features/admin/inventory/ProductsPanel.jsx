import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPrice } from '@/lib/money';
import { CategoryFilter } from './CategoryFilter';
import { nameById } from './nameById';
import { RetryAlert } from './RetryAlert';
import { PAGE_SIZE } from './useProductPages';

const STOCK_LABELS = { disponible: 'Disponible', reservada: 'Reservada', vendida: 'Agotado' };
const PUBLICATION_LABELS = { borrador: 'Borrador', programada: 'Programada' };
const ACTION_CLASS = 'flex size-11 items-center justify-center rounded-full hover:bg-canvas';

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
      className="flex min-h-11 flex-1 items-center gap-3 rounded-(--radius-badge) bg-canvas px-3 sm:max-w-[380px]"
    >
      <Icon name="search" className="size-5 text-muted" />
      <input
        type="search"
        name="q"
        value={text}
        onChange={(event) => setDraft({ query, text: event.target.value })}
        aria-label="Buscar por nombre o SKU"
        placeholder="Buscar por nombre o SKU..."
        className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-strong"
      />
    </form>
  );
}

function ProductRow({ product, taxonomies, onEdit, onDelete }) {
  return (
    <tr className="border-b border-line/30">
      <td className="py-2 pr-4 pl-12">
        <p className="text-base text-ink">{product.titulo}</p>
        <p className="text-xs text-muted">{product.sku}</p>
      </td>
      <td className="pr-4">{nameById(taxonomies.types, product.tipo_id)}</td>
      <td className="pr-4">{nameById(taxonomies.collections, product.coleccion_id)}</td>
      <td className="pr-4 whitespace-nowrap">{formatPrice(product.precio)}</td>
      <td className="pr-4">
        <span className="inline-block rounded-(--radius-badge) bg-canvas px-3 py-1 text-ink">{STOCK_LABELS[product.estado_stock]}</span>
        {PUBLICATION_LABELS[product.estado_publicacion] && (
          <span className="mt-1 block text-xs text-muted">{PUBLICATION_LABELS[product.estado_publicacion]}</span>
        )}
      </td>
      <td>
        <div className="flex gap-1">
          <button type="button" onClick={() => onEdit(product)} aria-label={`Editar ${product.titulo}`} className={ACTION_CLASS}>
            <Icon name="pencil" className="size-5" />
          </button>
          <button type="button" onClick={() => onDelete(product)} aria-label={`Eliminar ${product.titulo}`} className={ACTION_CLASS}>
            <Icon name="trash" className="size-5" />
          </button>
        </div>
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
  const pageButton = 'min-h-11 min-w-11 rounded-(--radius-badge) px-2';

  return (
    <nav aria-label="Paginación" className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
      <p>
        Mostrando {first}–{last} de {page.total} productos
      </p>
      <div className="flex items-center gap-1">
        <button type="button" disabled={!pageIndex || loading} onClick={() => goToPage(pageIndex - 1)} className={`${pageButton} disabled:opacity-50`}>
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
            className={`${pageButton} ${index === pageIndex ? 'bg-muted text-paper' : ''}`}
          >
            {index + 1}
          </button>
        ))}
        {data?.siguiente_cursor && (
          <button type="button" aria-label={`Página ${pageIndex + 2}`} disabled={loading} onClick={goToNextPage} className={pageButton}>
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

function TableBody({ pages, taxonomies, onEdit, onDelete }) {
  if (!pages.data) {
    return (
      <tbody>
        {Array.from({ length: PAGE_SIZE }, (_, index) => (
          <tr key={index}>
            <td colSpan={6} className="py-2">
              <Skeleton className="h-10 w-full" />
            </td>
          </tr>
        ))}
      </tbody>
    );
  }
  if (!pages.data.items.length) {
    return (
      <tbody>
        <tr>
          <td colSpan={6} className="py-10 text-center text-muted">
            No hay prendas que coincidan con la búsqueda.
          </td>
        </tr>
      </tbody>
    );
  }
  return (
    <tbody>
      {pages.data.items.map((product) => (
        <ProductRow key={product._id} product={product} taxonomies={taxonomies} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </tbody>
  );
}

/** Tarjeta «Productos» del wireframe P-10: búsqueda, filtro por categoría, tabla y paginación. */
export function ProductsPanel({ pages, taxonomies, onAdd, onEdit, onDelete }) {
  return (
    <section aria-labelledby="productos-titulo" className="rounded-(--radius-panel) bg-paper px-5 py-6">
      <div className="flex flex-wrap items-center gap-4">
        <h2 id="productos-titulo" className="mr-auto text-lg font-semibold text-ink">
          Productos
        </h2>
        <SearchForm query={pages.query} onSearch={pages.search} />
        <CategoryFilter types={taxonomies.types} selected={pages.typeSlugs} onChange={pages.setTypeSlugs} />
        <button type="button" onClick={onAdd} className="min-h-11 rounded-(--radius-badge) bg-ink px-3 text-sm text-paper hover:bg-strong">
          + Añadir producto
        </button>
      </div>

      {pages.status === 'error' && (
        <RetryAlert message={`No se pudo cargar el inventario: ${pages.error.message}`} onRetry={pages.reload} className="mt-4" />
      )}

      <div className="mt-4 overflow-x-auto">
        <table aria-labelledby="productos-titulo" aria-busy={pages.status === 'loading'} className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-canvas text-xs text-strong uppercase">
            <tr>
              <th scope="col" className="py-3 pl-12 font-medium">Producto</th>
              <th scope="col" className="font-medium">Categoría</th>
              <th scope="col" className="font-medium">Colección</th>
              <th scope="col" className="font-medium">Precio</th>
              <th scope="col" className="font-medium">Estado</th>
              <th scope="col" className="font-medium">Acciones</th>
            </tr>
          </thead>
          <TableBody pages={pages} taxonomies={taxonomies} onEdit={onEdit} onDelete={onDelete} />
        </table>
      </div>
      {pages.data && <Pagination pages={pages} page={pages.data} />}
    </section>
  );
}
