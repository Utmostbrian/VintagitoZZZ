import { useId } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 266px, 50vw';

function CategoryCard({ card, type }) {
  return (
    <li>
      <Link
        to={`/catalogo?tipo=${type.slug}`}
        className="group relative block aspect-266/342 overflow-hidden border-4 border-ink"
      >
        <ResponsiveImage
          source={card.cloudinary_public_id}
          alt=""
          width={266}
          height={342}
          sizes={CARD_IMAGE_SIZES}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute inset-0 flex flex-col items-center justify-end gap-2 bg-linear-to-b from-transparent to-scrim pb-3 text-paper lg:gap-[11px] lg:pb-[11px]">
          <span className="font-heading text-xl leading-none md:text-[30px]">{type.nombre}</span>
          <span className="font-heading text-sm leading-none underline decoration-2 underline-offset-[5px] md:text-[20px]">
            Ver más
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * «Nuestras Categorías»: tarjetas de site.categorias_portada que abren el catálogo filtrado por tipo (RF-12).
 * Desde lg, cajas, tipografía y separaciones del SVG Home (tarjetas de 266×342 y botón de 340×72).
 */
export function CategoryGrid({ cards }) {
  const titleId = useId();
  const types = useAsync(listGarmentTypes, []);
  const typeBySlug = new Map((types.data ?? []).map((type) => [type.slug, type]));
  const shownCards = cards.filter((card) => typeBySlug.has(card.tipo));

  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center px-4 pt-20 pb-16 md:pt-28 lg:mx-auto lg:max-w-canvas lg:px-0 lg:pt-[150px] lg:pb-0">
      <h2 id={titleId} className="font-heading text-4xl leading-none md:text-[70px]">
        Nuestras Categorías
      </h2>
      <AsyncStatus status={types.status} errorText="No pudimos cargar las categorías." />
      {types.status === 'success' && (
        <ul className="mt-10 grid w-full max-w-page grid-cols-2 gap-4 md:gap-8 lg:mt-[47px] lg:max-w-none lg:wf-w-1243 lg:grid-cols-4 lg:gap-x-[4.8%]">
          {shownCards.map((card) => (
            <CategoryCard key={card.tipo} card={card} type={typeBySlug.get(card.tipo)} />
          ))}
        </ul>
      )}
      <Button
        as={Link}
        to="/catalogo"
        size="lg"
        className="mt-12 md:min-h-[72px] md:min-w-[340px] md:text-[45px] lg:mt-[47px] lg:self-start lg:wf-ml-569"
      >
        Ver Catálogo
      </Button>
    </section>
  );
}
