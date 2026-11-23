import { useId } from 'react';
import { Link } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 568px, 50vw';

// Wireframe Home: la primera y la cuarta tarjeta ocupan las dos filas a los costados de la grilla.
const isTallCard = (index) => index % 3 === 0;

/** «Nuestras Colecciones»: estilos de site.colecciones_portada, cada uno a su página de colección (RF-12). */
export function StyleGrid({ cards, styles }) {
  const titleId = useId();
  const styleBySlug = new Map(styles.map((style) => [style.slug, style]));
  const shownCards = cards.filter((card) => styleBySlug.has(card.estilo));

  return (
    <section id="colecciones" aria-labelledby={titleId} className="mx-auto max-w-page scroll-mt-24 px-4 py-16 text-center">
      <img
        src="/assets/mascot/pose4.webp"
        alt=""
        width="485"
        height="300"
        loading="lazy"
        className="mx-auto aspect-485/300 w-56 object-cover md:w-[485px]"
      />
      <h2 id={titleId} className="mt-2 font-display text-4xl md:text-[4rem]">
        Nuestras Colecciones
      </h2>
      <ul className="mt-10 grid grid-cols-2 gap-4 md:gap-6 lg:h-[685px] lg:grid-flow-col lg:grid-cols-[367fr_568fr_367fr] lg:grid-rows-2">
        {shownCards.map((card, index) => {
          const style = styleBySlug.get(card.estilo);
          return (
            <li key={card.estilo} className={isTallCard(index) ? 'lg:row-span-2' : ''}>
              <Link
                to={`/colecciones/${style.slug}`}
                className="group relative block aspect-[4/5] size-full overflow-hidden rounded-(--radius-card) border-4 border-ink lg:aspect-auto"
              >
                <ResponsiveImage
                  source={card.cloudinary_public_id}
                  alt=""
                  width={568}
                  height={685}
                  sizes={CARD_IMAGE_SIZES}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ink/80 to-transparent px-5 pt-16 pb-5 text-left font-heading text-2xl leading-none text-paper md:text-[1.9rem]">
                  {style.nombre}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
