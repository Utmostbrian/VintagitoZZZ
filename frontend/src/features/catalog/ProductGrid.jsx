import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductCard } from './ProductCard';

const SKELETON_CARDS = 8;
const GRID = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-[76px] lg:gap-y-[77px]';

/** Grilla de 4 columnas del wireframe CATÁLOGO con sus estados de carga, vacío y error. */
export function ProductGrid({ pages, listName }) {
  if (pages.status === 'loading') {
    return (
      <div className={GRID} role="status" aria-label="Cargando prendas">
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <Skeleton key={index} className="aspect-[261/396]" />
        ))}
      </div>
    );
  }

  if (pages.status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-lg">No pudimos cargar las prendas. Revisa tu conexión e intenta otra vez.</p>
        <Button onClick={pages.reload}>Reintentar</Button>
      </div>
    );
  }

  if (!pages.items.length) {
    return <p className="py-16 text-center text-lg">No encontramos prendas con estos filtros. Quita alguno para ver más.</p>;
  }

  return (
    <>
      <ul className={GRID}>
        {pages.items.map((product, index) => (
          <li key={product._id}>
            <ProductCard product={product} listName={listName} position={index + 1} />
          </li>
        ))}
      </ul>
      {pages.hasMore && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <Button variant="outline" onClick={pages.loadMore} disabled={pages.moreStatus === 'loading'}>
            Ver más prendas
          </Button>
          {pages.moreStatus === 'error' && <p role="alert">No pudimos cargar más prendas. Intenta otra vez.</p>}
        </div>
      )}
    </>
  );
}
