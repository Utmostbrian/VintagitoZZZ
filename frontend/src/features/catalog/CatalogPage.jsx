import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';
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

  return (
    <>
      {banner && <PageBanner variant="catalog" photo={banner} title={banner.titulo} subtitle={banner.subtitulo} />}
      {site.status === 'error' && <h1 className="sr-only">Catálogo</h1>}
      <div className={`${CATALOG_BOX} flex flex-col pt-12 pb-16 lg:pt-14 lg:pb-[76px]`}>
        <h2 className="flex h-[50px] w-full max-w-[296px] items-center bg-ink px-[7px] font-heading text-[2rem] text-paper lg:ml-[90px] lg:text-[50.5px]">
          Todo
        </h2>
        <div className="mt-6 mb-8 flex flex-wrap items-center gap-4 lg:relative lg:mt-[21px] lg:block">
          {/* La caja dibuja los 300×40 del wireframe; el select la desborda 4 px arriba y abajo para dar 48 px de área táctil. */}
          <div className="relative h-11 w-full shrink-0 border-2 border-ink bg-paper bg-[url(/assets/icons/triangle-down.svg)] bg-[length:28.58px_15.75px] bg-[position:right_14px_top_11.25px] bg-no-repeat has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink sm:w-[300px] lg:absolute lg:top-0 lg:left-[88px] lg:h-10">
            <select
              aria-label="Categorías"
              value={selectedType}
              onChange={(event) => setValue('tipo', event.target.value)}
              className="absolute -top-[2px] -left-[2px] h-11 w-[calc(100%+4px)] appearance-none bg-transparent pl-[14px] font-heading text-lg outline-none lg:-top-[6px] lg:h-12 lg:pb-[3px] lg:pl-[9px] lg:text-[19.5px]"
            >
              <option value="">Categorías</option>
              {(types.data ?? []).map((type) => (
                <option key={type.slug} value={type.slug}>
                  {type.nombre}
                </option>
              ))}
            </select>
          </div>
          {site.data && (
            // Empieza 20 px a la derecha del borde de la segunda tarjeta (86 + una columna + 76); cada columna mide (100% − 390 px) / 4.
            <div
              className="flex flex-wrap gap-3 lg:relative lg:-top-[2px] lg:mr-[60px] lg:ml-[calc((100%-390px)/4+182px)] lg:justify-between"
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
