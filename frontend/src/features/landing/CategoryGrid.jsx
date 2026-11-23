import { useId } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { SectionError } from '@/components/ui/SectionError';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { listGarmentTypes } from '@/services/productService';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 267px, 50vw';

function CategoryCard({ card, type }) {
  return (
    <li>
      <Link
        to={`/catalogo?tipo=${type.slug}`}
        className="group relative block aspect-[267/342] overflow-hidden rounded-(--radius-card) border-4 border-ink"
      >
        <ResponsiveImage
          source={card.cloudinary_public_id}
          alt=""
          width={267}
          height={342}
          sizes={CARD_IMAGE_SIZES}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-1 bg-linear-to-t from-ink/80 to-transparent px-4 pt-16 pb-4 text-left text-paper">
          <span className="font-heading text-xl leading-none md:text-[1.65rem]">{type.nombre}</span>
          <span className="text-sm underline underline-offset-4">Ver más</span>
        </span>
      </Link>
    </li>
  );
}

/** «Nuestras Categorías»: tarjetas de site.categorias_portada que abren el catálogo filtrado por tipo (RF-12). */
export function CategoryGrid({ cards }) {
  const titleId = useId();
  const types = useAsync(listGarmentTypes, []);
  const typeBySlug = new Map((types.data ?? []).map((type) => [type.slug, type]));
  const shownCards = cards.filter((card) => typeBySlug.has(card.tipo));

  return (
    <section aria-labelledby={titleId} className="mx-auto max-w-page px-4 pt-20 pb-16 text-center md:pt-28">
      <h2 id={titleId} className="font-display text-4xl md:text-[4rem]">
        Nuestras Categorías
      </h2>
      {types.status === 'loading' && (
        <div className="mt-10 grid grid-cols-2 gap-4 md:gap-14 lg:grid-cols-4">
          {cards.map((card) => (
            <Skeleton key={card.tipo} className="aspect-[267/342] rounded-(--radius-card)" />
          ))}
        </div>
      )}
      {types.status === 'error' && <SectionError message="No pudimos cargar las categorías." onRetry={types.reload} />}
      {types.status === 'success' && (
        <ul className="mt-10 grid grid-cols-2 gap-4 md:gap-14 lg:grid-cols-4">
          {shownCards.map((card) => (
            <CategoryCard key={card.tipo} card={card} type={typeBySlug.get(card.tipo)} />
          ))}
        </ul>
      )}
      <Button as={Link} to="/catalogo" size="lg" className="mt-12 md:min-h-[72px] md:min-w-[340px] md:text-[2.5rem]">
        Ver Catálogo
      </Button>
    </section>
  );
}
