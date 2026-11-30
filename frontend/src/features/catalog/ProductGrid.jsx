import { useEffect, useRef } from 'react';
import { HOVER_GROW_CLASS } from '@/components/ui/hoverGrow';
import { CARD_FRAME, STATUS_TEXT } from './pageContainer';
import { ProductCard } from './ProductCard';

// Dos columnas con los huecos del SVG móvil y, desde lg, cuatro fluidas con los del SVG de 1440: las tarjetas crecen con
// la ventana.
const GRID_VARIANTS = {
  catalog: `${CARD_FRAME.catalog} gap-x-[79px] gap-y-[67px] lg:grid-cols-4 lg:gap-x-[76px] lg:gap-y-[75px]`,
  collection: `${CARD_FRAME.collection} gap-x-[70px] gap-y-[33px] lg:grid-cols-4 lg:gap-x-[79px] lg:gap-y-[75px]`,
};
// Hot feature (26/11/2026): catálogo y colecciones comparten el mismo zoom al pasar el cursor sobre la tarjeta.
const CARD_HOVER = { catalog: HOVER_GROW_CLASS, collection: HOVER_GROW_CLASS };

/** Pide la página siguiente cuando el final de la grilla entra en pantalla (RF-05: scroll infinito). */
function useLoadMoreOnScroll(pages) {
  const sentinel = useRef(null);
  const canLoad = pages.hasMore && pages.moreStatus === 'idle';
  const { loadMore } = pages;

  useEffect(() => {
    if (!canLoad || !sentinel.current) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        loadMore();
      }
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [canLoad, loadMore]);

  return sentinel;
}

/** Grilla de prendas de los wireframes CATÁLOGO y Colección, con sus estados en una línea de texto. */
export function ProductGrid({ pages, listName, variant, search }) {
  const sentinel = useLoadMoreOnScroll(pages);
  const statusClass = `${CARD_FRAME[variant]} ${STATUS_TEXT}`;

  if (pages.status === 'loading') return <p role="status" className={statusClass}>Cargando prendas…</p>;
  if (pages.status === 'error') {
    return <p role="alert" className={statusClass}>No pudimos cargar las prendas. Revisa tu conexión y vuelve a abrir la página.</p>;
  }
  if (!pages.items.length) {
    return (
      <p className={statusClass}>
        {search
          ? `No encontramos prendas para «${search}». Cambia o borra el texto del buscador.`
          : 'No encontramos prendas con estos filtros. Prueba con otra categoría o estilo.'}
      </p>
    );
  }

  return (
    <>
      <ul className={`grid grid-cols-2 ${GRID_VARIANTS[variant]}`}>
        {pages.items.map((product, index) => (
          <li key={product._id} className={CARD_HOVER[variant]}>
            <ProductCard product={product} listName={listName} position={index + 1} variant={variant} />
          </li>
        ))}
      </ul>
      <div ref={sentinel} aria-hidden="true" />
      {pages.moreStatus === 'loading' && <p role="status" className={statusClass}>Cargando más prendas…</p>}
      {pages.moreStatus === 'error' && <p role="alert" className={statusClass}>No pudimos cargar más prendas. Cambia un filtro o recarga la página.</p>}
    </>
  );
}
