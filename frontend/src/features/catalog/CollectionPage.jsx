import { useParams } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { useSite } from '@/context/SiteContext';
import { CARD_FRAME, STATUS_TEXT } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';

function CollectionContent({ status, style }) {
  if (status === 'loading') return <p role="status" className={`${CARD_FRAME.collection} py-16 ${STATUS_TEXT}`}>Cargando colección…</p>;
  if (status === 'error') {
    return (
      <p role="alert" className={`${CARD_FRAME.collection} py-16 ${STATUS_TEXT}`}>
        No pudimos cargar la colección. Revisa tu conexión y vuelve a abrir la página.
      </p>
    );
  }

  const banner = style.colecciones.find((collection) => collection.portada);
  return (
    <div className="flex flex-col gap-[62px] pb-[124px] lg:gap-[74px] lg:pb-[92px]">
      <PageBanner
        variant="collection"
        photo={banner && { cloudinary_public_id: banner.portada, texto_alternativo: '' }}
        title="Colección"
        titleDetail={style.nombre}
      />
      <ProductBrowser filters={{ estilo: [style.slug] }} listName={`coleccion_${style.slug}`} variant="collection" />
    </div>
  );
}

/**
 * P-02 por estilo (/colecciones/:slug, wireframes «Colección …»): banner «Colección <Estilo>» con la portada de su
 * colección y sus prendas (RF-01). La 404 queda fuera del lienzo móvil porque tiene su propia escala.
 */
export default function CollectionPage() {
  const { slug } = useParams();
  const site = useSite();
  const style = site.data?.styles.find((item) => item.slug === slug);

  if (site.status === 'success' && !style) return <NotFound />;
  return (
    <div className="mobile-canvas">
      <CollectionContent status={site.status} style={style} />
    </div>
  );
}
