import { useId, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { listProducts } from '@/services/productService';

const MAX_RESULTS = 6;

/** Buscador de prendas del catálogo para vincularlas a una publicación (social_posts.product_ids). */
export function ProductPicker({ linkedIds, onPick }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState({ status: 'idle', items: [] });
  const inputId = useId();

  async function runSearch() {
    const text = query.trim();
    if (!text) return;
    setSearch({ status: 'loading', items: [] });
    try {
      const { items } = await listProducts({ q: text, limite: MAX_RESULTS });
      setSearch({ status: 'success', items });
    } catch (error) {
      setSearch({ status: 'error', items: [], message: error.message });
    }
  }

  const results = search.items.filter((product) => !linkedIds.includes(product._id));

  return (
    <div>
      <label htmlFor={inputId} className="sr-only">
        Buscar prenda para vincular
      </label>
      <div className="flex items-center gap-2 rounded-panel border border-line bg-paper p-0.5 pl-3 focus-within:border-ink">
        <Icon name="search" className="size-5 text-muted" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            runSearch();
          }}
          placeholder="Buscar prenda para vincular…"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm placeholder:text-muted focus:outline-none"
        />
        <button type="button" onClick={runSearch} className="min-h-11 rounded-panel px-3 text-sm font-semibold hover:bg-canvas">
          Buscar
        </button>
      </div>
      {search.status === 'loading' && <p className="mt-2 text-sm text-strong">Buscando prendas…</p>}
      {search.status === 'error' && (
        <p role="alert" className="mt-2 text-sm">
          No se pudo buscar: {search.message}
        </p>
      )}
      {search.status === 'success' && !results.length && <p className="mt-2 text-sm text-strong">Ninguna prenda coincide con «{query.trim()}».</p>}
      {results.length > 0 && (
        <ul aria-label="Prendas encontradas" className="mt-2 flex flex-wrap gap-2">
          {results.map((product) => (
            <li key={product._id}>
              <button
                type="button"
                onClick={() => onPick(product)}
                className="min-h-11 rounded-panel border border-ink px-3 text-left text-sm hover:bg-canvas"
              >
                + {product.titulo}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
