import { useParams } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { useSite } from '@/context/SiteContext';
import { CATALOG_BOX } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';

/**
 * P-02 por estilo (/colecciones/:slug y /catalogo/:slug, wireframes «Colección …»): banner «Colección <Estilo>» con la
 * portada de su colección y sus prendas (RF-01). /catalogo/:slug/:collectionSlug muestra una sola colección del estilo.
 */
export default function CollectionPage() {
  const { slug, collectionSlug } = useParams();
  const site = useSite();

  if (site.status === 'loading') return <p role="status" className={`${CATALOG_BOX} py-16`}>Cargando colección…</p>;
  if (site.status === 'error') {
    return (
      <p role="alert" className={`${CATALOG_BOX} py-16`}>
        No pudimos cargar la colección. Revisa tu conexión y vuelve a abrir la página.
      </p>
    );
  }

  const style = site.data.styles.find((item) => item.slug === slug);
  const collection = collectionSlug ? style?.colecciones.find((item) => item.slug === collectionSlug) : undefined;
  if (!style || (collectionSlug && !collection)) return <NotFound />;
  const banner = collection ?? style.colecciones.find((item) => item.portada);
  const filters = collection ? { estilo: [slug], coleccion: [collectionSlug] } : { estilo: [slug] };

  return (
    <div className={`${CATALOG_BOX} flex flex-col gap-12 pb-16 lg:gap-[74px] lg:pb-[92px]`}>
      <PageBanner
        variant="collection"
        photo={banner?.portada && { cloudinary_public_id: banner.portada, texto_alternativo: `Portada de la colección ${banner.nombre}` }}
        title="Colección"
        titleDetail={collection?.nombre ?? style.nombre}
      />
      <ProductBrowser filters={filters} listName={`coleccion_${[slug, collectionSlug].filter(Boolean).join('_')}`} variant="collection" />
    </div>
  );
}
