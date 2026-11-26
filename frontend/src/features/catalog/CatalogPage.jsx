import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
import { CategorySelect } from './CategorySelect';
import { Chip } from './Chip';
import { CATALOG_BOX } from './pageContainer';
import { PageBanner } from './PageBanner';
import { ProductBrowser } from './ProductBrowser';
import { useFilters } from './useFilters';

const LIST_NAME = 'catalogo';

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
      {banner && <PageBanner variant="catalog" photo={banner} title={banner.titulo} subtitle={banner.subtitulo} />}
      {site.status === 'error' && <h1 className="sr-only">Catálogo</h1>}
      <div className={`${CATALOG_BOX} flex flex-col pt-12 pb-16 lg:pt-14 lg:pb-[76px]`}>
        <h2 className="flex h-[50px] w-full max-w-[296px] items-center bg-ink px-[7px] font-heading text-[2rem] text-paper lg:ml-[90px] lg:text-[50.5px]">
          Todo
        </h2>
        <div className="mt-6 mb-8 flex flex-wrap items-center gap-4 lg:relative lg:mt-[21px] lg:block">
          <CategorySelect
            label="Categorías"
            options={categoryOptions}
            value={selectedType}
            onChange={(slug) => setValue('tipo', slug)}
            className="w-full shrink-0 sm:w-[300px] lg:absolute lg:top-0 lg:left-[88px]"
          />
          {site.data && (
            // Empieza 20 px a la derecha del borde de la segunda tarjeta (86 + una columna + 76); cada columna mide (100% − 390 px) / 4.
            // Entre píldoras quedan 28 px fijos como en el wireframe; con justify-between se separaban en pantallas anchas.
            <div
              className="flex flex-wrap gap-3 lg:relative lg:-top-[2px] lg:mr-[60px] lg:ml-[calc((100%-390px)/4+182px)] lg:gap-x-[28px]"
              aria-label="Estilos"
              role="group"
            >
              {site.data.styles.map((style) => (
                <Chip key={style.slug} selected={query.estilo?.includes(style.slug) ?? false} onClick={() => toggle('estilo', style.slug)}>
                  {style.nombre}
                </Chip>
              ))}
            </div>
          )}
        </div>
        <ProductBrowser filters={query} listName={LIST_NAME} variant="catalog" />
      </div>
    </>
  );
}
