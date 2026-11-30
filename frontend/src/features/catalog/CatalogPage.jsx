import { catalogPath } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
import { CategorySelect } from './CategorySelect';
import { StyleChip } from './StyleChip';
import { CATALOG_BOX } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';
import { useFilters } from './useFilters';

const LIST_NAME = 'catalogo';
const PAGE_HEADING = 'Catálogo';

// La canónica es /catalogo sin filtros: cada combinación de filtros es la misma página para los buscadores.
function CatalogSeo({ banner }) {
  const title = banner?.titulo || PAGE_HEADING;
  const image = banner?.cloudinary_public_id && { source: banner.cloudinary_public_id, alt: banner.texto_alternativo };
  return <SeoHead path={catalogPath()} title={title} description={banner?.subtitulo} image={image} breadcrumbs={[{ name: title, path: catalogPath() }]} />;
}

/** P-02 Catálogo (wireframe CATÁLOGO): banner del sitio, «Todo», categorías, estilos y prendas (RF-01 a RF-03, RF-05). */
export default function CatalogPage() {
  const site = useSite();
  const types = useAsync(listGarmentTypes, []);
  const { query, toggle, setValue } = useFilters();
  const banner = site.data?.site.bloques.catalogo;
  const selectedType = query.tipo?.length === 1 ? query.tipo[0] : '';
  const categoryOptions = [{ value: '', label: 'Categorías' }, ...(types.data ?? []).map((type) => ({ value: type.slug, label: type.nombre }))];

  return (
    <>
      <CatalogSeo banner={banner} />
      {banner && <PageBanner variant="catalog" photo={banner} title={banner.titulo} subtitle={banner.subtitulo} />}
      {site.status !== 'loading' && !banner && <h1 className="sr-only">{PAGE_HEADING}</h1>}
      <div className={`${CATALOG_BOX} flex flex-col pt-12 pb-16 lg:pt-14 lg:pb-[76px]`}>
        <h2 className="flex h-[50px] w-full max-w-[296px] items-center bg-ink px-[7px] font-heading text-[2rem] text-paper lg:ml-[90px] lg:text-[50.5px]">
          Todo
        </h2>
        <div className="mt-6 mb-8 flex flex-wrap items-center gap-4 lg:mt-[21px] lg:flex-nowrap lg:gap-x-[55px] lg:pr-[60px] lg:pl-[88px]">
          <CategorySelect
            label="Categorías"
            options={categoryOptions}
            value={selectedType}
            onChange={(slug) => setValue('tipo', slug)}
            className="w-full shrink-0 sm:w-[300px]"
          />
          {site.data && (
            // Como en el wireframe: las píldoras siguen al selector y llenan la fila hasta el margen derecho, a 28 px entre sí.
            <div
              className="flex min-w-0 flex-wrap gap-3 lg:flex-1 lg:gap-x-[28px]"
              aria-label="Estilos"
              role="group"
            >
              {site.data.styles.map((style) => (
                <StyleChip
                  key={style.slug}
                  selected={query.estilo?.includes(style.slug) ?? false}
                  onClick={() => toggle('estilo', style.slug)}
                >
                  {style.nombre}
                </StyleChip>
              ))}
            </div>
          )}
        </div>
        <ProductBrowser filters={query} listName={LIST_NAME} variant="catalog" />
      </div>
    </>
  );
}
