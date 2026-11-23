import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';
import { ActiveFilterChips } from './ActiveFilterChips';
import { FilterPanel } from './FilterPanel';
import { resultsLabel } from './filterLabels';
import { ProductGrid } from './ProductGrid';
import { useFilters } from './useFilters';
import { useProductPages } from './useProductPages';

/**
 * Listado filtrable compartido por el catálogo y las colecciones: botón de filtros, conteo,
 * filtros aplicados y grilla. `fixedFilters` fija lo que la página ya define (p. ej. el estilo); `types` son los tipos de prenda de la API.
 */
export function ProductBrowser({ fixedFilters = {}, listName, types }) {
  const { query, active, toggle, remove, setValue } = useFilters();
  const pages = useProductPages({ ...query, ...fixedFilters }, listName);
  const { data: siteData } = useSite();
  const [panelOpen, setPanelOpen] = useState(false);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  // shortcut: las tallas salen de las prendas ya vistas en la visita porque la API no expone facetas (issue #1); cambiar cuando exista.
  const [seenSizes, setSeenSizes] = useState([]);
  const newSizes = [...new Set([...pages.items.map((item) => item.talla_etiqueta), ...(query.talla ?? [])])].filter(
    (size) => size && !seenSizes.includes(size),
  );
  if (newSizes.length) setSeenSizes([...seenSizes, ...newSizes]);

  const names = { styles: siteData?.styles ?? [], types };

  return (
    <section aria-label="Prendas" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => setPanelOpen(true)}>
          <Icon name="layout" className="size-5" />
          Filtros
        </Button>
        {pages.status === 'success' && (
          <p className="text-lg" aria-live="polite">
            {resultsLabel(pages.total)}
          </p>
        )}
        <ActiveFilterChips active={active} names={names} onRemove={remove} />
      </div>
      <FilterPanel
        open={panelOpen}
        onClose={closePanel}
        query={query}
        types={types}
        sizes={seenSizes}
        total={pages.total}
        onToggle={toggle}
        onSetValue={setValue}
      />
      <ProductGrid pages={pages} listName={listName} />
    </section>
  );
}
