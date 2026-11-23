import { useParams } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
import { Chip } from './Chip';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';
import { useFilters } from './useFilters';

const COLLECTION_MASCOT = '/assets/mascot/pose6.webp';

/** P-02 por estilo (/colecciones/:slug): banner «Colección <Estilo>» y sus prendas (RF-01). */
export default function CollectionPage() {
  const { slug } = useParams();
  const site = useSite();
  const types = useAsync(listGarmentTypes, []);
  const { query, toggle } = useFilters();

  if (site.status === 'loading') return <Skeleton className="mx-4 mt-10 h-[220px] sm:h-[320px] md:mt-[72px] lg:mx-auto lg:h-[441px] lg:max-w-page" />;
  if (site.status === 'error') {
    return (
      <div role="alert" className="page-container flex flex-col items-center gap-4 py-20 text-center">
        <h1 className="font-heading text-3xl">No pudimos cargar la colección</h1>
        <Button onClick={site.reload}>Reintentar</Button>
      </div>
    );
  }

  const style = site.data.styles.find((item) => item.slug === slug);
  if (!style) return <NotFound />;
  const cover = site.data.site.colecciones_portada.find((item) => item.estilo === slug && item.visible);
  const collections = style.colecciones ?? [];

  return (
    <>
      <PageBanner
        variant="collection"
        photo={cover && { cloudinary_public_id: cover.cloudinary_public_id, texto_alternativo: '' }}
        title={
          <>
            Colección <span className="block font-heading text-3xl sm:text-5xl sm:ml-16 lg:ml-[190px] lg:text-[4rem]">{style.nombre}</span>
          </>
        }
        mascot={COLLECTION_MASCOT}
      />
      <div className="page-container flex flex-col gap-8 py-12 lg:py-16">
        {collections.length > 1 && (
          <div className="flex flex-wrap gap-3 lg:gap-6" aria-label="Colecciones" role="group">
            {collections.map((collection) => (
              <Chip
                key={collection.slug}
                selected={query.coleccion?.includes(collection.slug) ?? false}
                onClick={() => toggle('coleccion', collection.slug)}
              >
                {collection.nombre}
              </Chip>
            ))}
          </div>
        )}
        <ProductBrowser fixedFilters={{ estilo: [slug] }} listName={`coleccion_${slug}`} types={types.data ?? []} />
      </div>
    </>
  );
}
