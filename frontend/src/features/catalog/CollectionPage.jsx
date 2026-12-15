import { useParams } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { catalogPath } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { useSite } from '@/context/SiteContext';
import { CARD_FRAME, STATUS_TEXT } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';

// Igual que el HTML del Core API para bots: la canónica es /catalogo/:estilo[/:coleccion] aunque se entre por /colecciones.
function CollectionSeo({ style, collection }) {
  const taxonomy = collection ?? style;
  const cover = taxonomy.portada || taxonomy.imagen;
  const breadcrumbs = [{ name: style.nombre, path: catalogPath(style.slug) }];
  if (collection) breadcrumbs.push({ name: collection.nombre, path: catalogPath(style.slug, collection.slug) });
  return (
    <SeoHead
      path={breadcrumbs.at(-1).path}
      title={taxonomy.nombre}
      description={taxonomy.descripcion}
      image={cover && { source: cover, alt: taxonomy.nombre }}
      breadcrumbs={breadcrumbs}
    />
  );
}

function CollectionContent({ status, style, collection }) {
  if (status === 'loading') return <p role="status" className={`${CARD_FRAME.collection} py-16 ${STATUS_TEXT}`}>Cargando colección…</p>;
  if (status === 'error') {
    return (
      <p role="alert" className={`${CARD_FRAME.collection} py-16 ${STATUS_TEXT}`}>
        No pudimos cargar la colección. Revisa tu conexión y vuelve a abrir la página.
      </p>
    );
  }

  const banner = collection ?? style.colecciones.find((item) => item.portada);
  // Por colección y no por estilo: su lista puede traer prendas de otro estilo (cambio 55).
  const collections = collection ? [collection] : style.colecciones;
  const filters = collections.length ? { coleccion: collections.map((item) => item.slug) } : { estilo: [style.slug] };
  return (
    <div className="flex flex-col gap-[62px] pb-[124px] lg:gap-[74px] lg:pb-[92px]">
      <CollectionSeo style={style} collection={collection} />
      <PageBanner
        variant="collection"
        photo={banner?.portada && { cloudinary_public_id: banner.portada, texto_alternativo: `Portada de la colección ${banner.nombre}` }}
        title="Colección"
        titleDetail={collection?.nombre ?? style.nombre}
      />
      <ProductBrowser filters={filters} listName={`coleccion_${[style.slug, collection?.slug].filter(Boolean).join('_')}`} variant="collection" />
    </div>
  );
}

/**
 * P-02 por estilo (/colecciones/:slug y /catalogo/:slug, wireframes «Colección …»): banner «Colección <Estilo>» con la
 * portada de su colección y las prendas de sus colecciones (RF-01). /catalogo/:slug/:collectionSlug muestra una sola colección del estilo.
 * La 404 queda fuera del lienzo móvil porque tiene su propia escala.
 */
export default function CollectionPage() {
  const { slug, collectionSlug } = useParams();
  const site = useSite();
  const style = site.data?.styles.find((item) => item.slug === slug);
  const collection = collectionSlug ? style?.colecciones.find((item) => item.slug === collectionSlug) : undefined;

  if (site.status === 'success' && (!style || (collectionSlug && !collection))) return <NotFound />;
  return (
    <div className="mobile-canvas">
      <CollectionContent status={site.status} style={style} collection={collection} />
    </div>
  );
}
