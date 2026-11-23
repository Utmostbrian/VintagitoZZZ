import { ProductGrid } from './ProductGrid';
import { useFilters } from './useFilters';
import { useProductPages } from './useProductPages';

/**
 * Prendas del catálogo y de las colecciones con los filtros de la URL. `fixedFilters` fija lo que
 * la página ya define (p. ej. el estilo de la colección).
 */
export function ProductBrowser({ fixedFilters = {}, listName, variant }) {
  const { query } = useFilters();
  const pages = useProductPages({ ...query, ...fixedFilters }, listName);

  return (
    <section aria-label="Prendas">
      <ProductGrid pages={pages} listName={listName} variant={variant} />
    </section>
  );
}
