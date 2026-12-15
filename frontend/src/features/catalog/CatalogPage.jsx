import { useEffect } from 'react';
import { catalogPath } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
import { CategorySelect } from './CategorySelect';
import { StyleChip } from './StyleChip';
import { StyleFilter } from './StyleFilter';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';
import { useFilters } from './useFilters';

const LIST_NAME = 'catalogo';
const PAGE_HEADING = 'Catálogo';
const ALL_TYPES_LABEL = 'Todo';

// La canónica es /catalogo sin filtros: cada combinación de filtros es la misma página para los buscadores.
function CatalogSeo({ banner }) {
  const title = banner?.titulo || PAGE_HEADING;
  const image = banner?.cloudinary_public_id && { source: banner.cloudinary_public_id, alt: banner.texto_alternativo };
  return <SeoHead path={catalogPath()} title={title} description={banner?.subtitulo} image={image} breadcrumbs={[{ name: title, path: catalogPath() }]} />;
}

// Un estilo de la URL sin píldora (p. ej. Y2K, retirado en el cambio 50) filtraría sin que el comprador pudiera verlo ni
// quitarlo (cambio 7): se saca de la URL sin sumar una entrada al historial, para que «atrás» no vuelva a él.
function useDropStylesWithoutChip(styles, selectedSlugs, setValue) {
  useEffect(() => {
    if (!styles || !selectedSlugs) return;
    const withChip = selectedSlugs.filter((slug) => styles.some((style) => style.slug === slug));
    if (withChip.length < selectedSlugs.length) setValue('estilo', withChip.join(','), { replace: true });
  }, [styles, selectedSlugs, setValue]);
}

/** P-02 Catálogo (wireframe CATÁLOGO): banner del sitio, tipo elegido («Todo»), categorías, estilos y prendas (RF-01 a RF-03, RF-05). */
export default function CatalogPage() {
  const site = useSite();
  const types = useAsync(listGarmentTypes, []);
  const { query, toggle, setValue } = useFilters();
  useDropStylesWithoutChip(site.data?.styles, query.estilo, setValue);
  const banner = site.data?.site.bloques.catalogo;
  const selectedType = query.tipo?.length === 1 ? query.tipo[0] : '';
  const categoryOptions = [{ value: '', label: ALL_TYPES_LABEL }, ...(types.data ?? []).map((type) => ({ value: type.slug, label: type.nombre }))];
  // El rótulo negro nombra el tipo de prenda elegido (pedido del 15/12/2026); sin filtro, «Todo».
  const listHeading = categoryOptions.find((option) => option.value === selectedType)?.label ?? ALL_TYPES_LABEL;

  return (
    <div className="mobile-canvas">
      <CatalogSeo banner={banner} />
      {banner && <PageBanner variant="catalog" photo={banner} title={banner.titulo} subtitle={banner.subtitulo} />}
      {site.status !== 'loading' && !banner && <h1 className="sr-only">{PAGE_HEADING}</h1>}
      <div className="flex flex-col pt-[97px] pb-[244px] lg:pt-14 lg:pb-[76px]">
        <h2 className="flex h-[50px] w-full max-w-[296px] items-center bg-ink px-[7px] font-heading text-[2rem] text-paper max-lg:sr-only lg:ml-[90px] lg:text-[50.5px]">
          {listHeading}
        </h2>
        <div className="mb-[83px] flex items-center gap-x-[23px] pl-[56px] lg:mt-[21px] lg:mb-8 lg:gap-x-[55px] lg:pr-[60px] lg:pl-[88px]">
          <CategorySelect
            label="Categorías"
            options={categoryOptions}
            value={selectedType}
            onChange={(slug) => setValue('tipo', slug)}
            className="w-[302px] shrink-0 lg:w-[300px]"
          />
          {site.data && (
            <StyleFilter
              styles={site.data.styles}
              selected={query.estilo ?? []}
              onApply={(slugs) => setValue('estilo', slugs.join(','))}
              className="lg:hidden"
            />
          )}
          {site.data && (
            // Como en el wireframe: las píldoras siguen al selector a 28 px entre sí y pasan a otra línea si no caben.
            <div
              className="flex min-w-0 flex-wrap gap-3 max-lg:hidden lg:flex-1 lg:gap-x-[28px]"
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
    </div>
  );
}
