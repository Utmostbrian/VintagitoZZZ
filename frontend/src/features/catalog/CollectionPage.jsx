import { useParams } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { useSite } from '@/context/SiteContext';
import { collectionCover } from './collectionCover';
import { CATALOG_CONTAINER } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';

/** P-02 por estilo (/colecciones/:slug, wireframes «Colección …»): banner «Colección <Estilo>» y sus prendas (RF-01). */
export default function CollectionPage() {
  const { slug } = useParams();
  const site = useSite();

  if (site.status === 'loading') return <p role="status" className={`${CATALOG_CONTAINER} py-16`}>Cargando colección…</p>;
  if (site.status === 'error') {
    return (
      <p role="alert" className={`${CATALOG_CONTAINER} py-16`}>
        No pudimos cargar la colección. Revisa tu conexión y vuelve a abrir la página.
      </p>
    );
  }

  const style = site.data.styles.find((item) => item.slug === slug);
  if (!style) return <NotFound />;
  const cover = collectionCover(site.data, slug);

  return (
    <div className={`${CATALOG_CONTAINER} flex flex-col gap-12 pb-16 lg:gap-[74px] lg:pb-[92px]`}>
      <PageBanner
        variant="collection"
        photo={cover && { cloudinary_public_id: cover.cloudinary_public_id, texto_alternativo: '' }}
        title="Colección"
        titleDetail={style.nombre}
      />
      <ProductBrowser fixedFilters={{ estilo: [slug] }} listName={`coleccion_${slug}`} variant="collection" />
    </div>
  );
}
