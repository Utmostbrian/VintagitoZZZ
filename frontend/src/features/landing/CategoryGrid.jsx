import { useId } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';

// Desde lg cada tarjeta ocupa una de las cuatro columnas fluidas: alrededor de un quinto de la ventana.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 21vw, 50vw';

// Hot feature (26/11/2026): con el cursor encima la tarjeta crece un 20 % sobre sus vecinas, con una subida suave.
const CARD_HOVER_CLASS =
  'transition-transform duration-300 ease-out pointer-fine:hover:z-10 pointer-fine:hover:scale-120 focus-visible:z-10 focus-visible:scale-120';

function CategoryCard({ card, type }) {
  return (
    <li>
      <Link
        to={`/catalogo?tipo=${type.slug}`}
        className={`group relative block aspect-266/342 overflow-hidden border-4 border-ink ${CARD_HOVER_CLASS}`}
      >
        <ResponsiveImage
          source={card.cloudinary_public_id}
          alt=""
          width={266}
          height={342}
          sizes={CARD_IMAGE_SIZES}
          className="size-full object-cover"
        />
        <span className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-linear-to-b from-transparent to-scrim pb-3 text-paper lg:gap-[8px] lg:pb-[14px]">
          <span className="font-heading text-xl leading-none md:text-[30px]">{type.nombre}</span>
          <span className="text-sm leading-none font-semibold underline decoration-2 underline-offset-[5px] transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 group-focus-visible:opacity-100 md:text-[18px] lg:mr-[1.75px]">
            Ver más
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * «Nuestras Categorías»: tarjetas de site.categorias_portada que abren el catálogo filtrado por tipo (RF-12).
 * Desde lg, cuatro columnas fluidas con los márgenes (99 y 98 px) y el hueco (59,5 px) del SVG Home; las tarjetas
 * crecen con la ventana y guardan la proporción 266×342.
 */
export function CategoryGrid({ cards }) {
  const titleId = useId();
  const types = useAsync(listGarmentTypes, []);
  const typeBySlug = new Map((types.data ?? []).map((type) => [type.slug, type]));
  const shownCards = cards.filter((card) => typeBySlug.has(card.tipo));

  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center px-4 pt-20 pb-16 md:pt-28 lg:px-0 lg:pt-[151px] lg:pb-0">
      <h2 id={titleId} className="font-heading text-4xl leading-none md:text-[70px]">
        Nuestras Categorías
      </h2>
      <AsyncStatus status={types.status} errorText="No pudimos cargar las categorías." />
      {types.status === 'success' && (
        <ul className="mt-10 grid w-full max-w-page grid-cols-2 gap-4 md:gap-8 lg:mt-[47px] lg:mr-[98px] lg:ml-[99px] lg:w-auto lg:max-w-none lg:self-stretch lg:grid-cols-4 lg:gap-x-[59.5px]">
          {shownCards.map((card) => (
            <CategoryCard key={card.tipo} card={card} type={typeBySlug.get(card.tipo)} />
          ))}
        </ul>
      )}
      <Button
        as={Link}
        to="/catalogo"
        size="lg"
        className="mt-12 md:min-h-[72px] md:min-w-[340px] md:text-[45px] lg:relative lg:mt-[47px] lg:self-start lg:wf-cx-739"
      >
        Ver Catálogo
      </Button>
    </section>
  );
}
