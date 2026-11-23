import { ProductGrid } from './ProductGrid';
import { useProductPages } from './useProductPages';

/** Prendas del catálogo y de las colecciones. `filters` trae solo lo que la pantalla muestra: sus controles o el estilo de la colección. */
export function ProductBrowser({ filters, listName, variant }) {
  const pages = useProductPages(filters, listName);

  return (
    <section aria-label="Prendas">
      <ProductGrid pages={pages} listName={listName} variant={variant} search={filters.q} />
    </section>
  );
}
