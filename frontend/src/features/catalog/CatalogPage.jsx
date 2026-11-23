import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
import { Chip } from './Chip';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';
import { useFilters } from './useFilters';

const CATALOG_MASCOT = '/assets/mascot/logo-logosinfondo.webp';
const LIST_NAME = 'catalogo';

/** P-02 Catálogo: banner del sitio, categorías, estilos y listado filtrable (RF-01 a RF-03, RF-05). */
export default function CatalogPage() {
  const site = useSite();
  const types = useAsync(listGarmentTypes, []);
  const { query, toggle, setValue } = useFilters();
  const banner = site.data?.site.bloques.catalogo;
  const selectedType = query.tipo?.length === 1 ? query.tipo[0] : '';

  return (
    <>
      {banner && (
        <PageBanner variant="catalog" photo={banner} title={banner.titulo} subtitle={banner.subtitulo} mascot={CATALOG_MASCOT} />
      )}
      {site.status === 'error' && <h1 className="sr-only">Catálogo</h1>}
      {site.status === 'loading' && (
        <Skeleton className="mt-10 h-[220px] sm:h-[320px] md:mt-[75px] lg:h-[441px]" />
      )}
      <div className="page-container flex flex-col gap-6 py-12 lg:py-10">
        <h2 className="flex h-[50px] w-full max-w-[296px] items-center bg-ink px-5 font-heading text-3xl text-paper">Todo</h2>
        <div className="flex flex-wrap items-center gap-4 lg:gap-6">
          <select
            aria-label="Categorías"
            value={selectedType}
            onChange={(event) => setValue('tipo', event.target.value)}
            className="min-h-11 w-full border-2 border-ink bg-paper px-3 text-lg sm:w-[300px]"
          >
            <option value="">Categorías</option>
            {(types.data ?? []).map((type) => (
              <option key={type.slug} value={type.slug}>
                {type.nombre}
              </option>
            ))}
          </select>
          {site.data && (
            <div className="flex flex-wrap gap-3 lg:gap-6" aria-label="Estilos" role="group">
              {site.data.styles.map((style) => (
                <Chip key={style.slug} selected={query.estilo?.includes(style.slug) ?? false} onClick={() => toggle('estilo', style.slug)}>
                  {style.nombre}
                </Chip>
              ))}
            </div>
          )}
        </div>
        <ProductBrowser listName={LIST_NAME} types={types.data ?? []} />
      </div>
    </>
  );
}
