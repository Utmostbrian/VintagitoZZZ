import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { SectionError } from '@/components/ui/SectionError';
import { Skeleton } from '@/components/ui/Skeleton';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { listFeaturedProducts } from '@/services/productService';
import { carouselSlots } from './carouselSlots';
import { PlaybackToggle } from './PlaybackToggle';

const FEATURED_LIST = 'destacados';

/** Tiempo que cada favorito queda al centro antes de que el carrusel avance solo. */
export const FEATURED_AUTOPLAY_MS = 4000;

// Medidas del wireframe Home: tarjeta de 265 px, vecinas a 312 px del centro y extremas a 600 px, giradas.
// Las extremas recién asoman desde 897 px de ancho; se ocultan bajo lg para que el teclado no enfoque nada fuera de la pantalla (WCAG 2.4.11).
const SLOT_CLASSES = {
  [-2]: 'z-8 -translate-x-[226%] rotate-y-35 blur-[2px] max-lg:hidden',
  [-1]: 'z-9 -translate-x-[118%]',
  0: 'z-10 shadow-float',
  1: 'z-9 translate-x-[118%]',
  2: 'z-8 translate-x-[226%] -rotate-y-35 blur-[2px] max-lg:hidden',
};

const SLOT_BASE_CLASS =
  'absolute inset-0 overflow-hidden rounded-(--radius-card) transition-[translate,transform,filter,box-shadow] duration-500 motion-reduce:transition-none';

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function FeaturedImage({ product }) {
  return (
    <ResponsiveImage
      source={product.imagenes[0]}
      alt={product.titulo}
      width={265}
      height={342}
      sizes="265px"
      className="size-full object-cover"
    />
  );
}

function useAutoplay(count, setActive) {
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [interrupted, setInterrupted] = useState(false);

  useEffect(() => {
    if (!playing || interrupted || count < 2) return undefined;
    const timer = setInterval(() => setActive((current) => (current + 1) % count), FEATURED_AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [playing, interrupted, count, setActive]);

  // El patrón de carrusel de WAI-ARIA detiene la rotación mientras el puntero o el foco están dentro.
  const interruptionHandlers = {
    onMouseEnter: () => setInterrupted(true),
    onMouseLeave: () => setInterrupted(false),
    onFocus: () => setInterrupted(true),
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setInterrupted(false);
    },
  };
  const toggle = () => {
    setPlaying((current) => !current);
    setInterrupted(false);
  };
  return { playing, toggle, interruptionHandlers };
}

function FeaturedCarousel({ products }) {
  const location = useLocation();
  const [active, setActive] = useState(0);
  const { playing, toggle, interruptionHandlers } = useAutoplay(products.length, setActive);
  const centerLinkRef = useRef(null);
  const focusCenterOnMove = useRef(false);

  // La tarjeta lateral activada se desmonta al pasar al centro como enlace; el foco la sigue (WCAG 2.4.3).
  useEffect(() => {
    if (!focusCenterOnMove.current) return;
    focusCenterOnMove.current = false;
    centerLinkRef.current?.focus();
  }, [active]);

  const bringToCenter = (index) => {
    focusCenterOnMove.current = true;
    setActive(index);
  };

  return (
    <div {...interruptionHandlers}>
      <div className="relative mx-auto mt-10 h-[262px] w-[200px] perspective-[800px] md:h-[342px] md:w-[265px]">
        {carouselSlots(products.length, active).map(({ index, offset }) => {
          const product = products[index];
          const slotClass = `${SLOT_BASE_CLASS} ${SLOT_CLASSES[offset]}`;
          return offset === 0 ? (
            <Link
              key={product._id}
              ref={centerLinkRef}
              to={productHref(location, product._id)}
              aria-current
              onClick={() => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: FEATURED_LIST, posicion: index })}
              className={slotClass}
            >
              <FeaturedImage product={product} />
            </Link>
          ) : (
            <button
              key={product._id}
              type="button"
              aria-label={`Ver ${product.titulo}`}
              onClick={() => bringToCenter(index)}
              className={`${slotClass} cursor-pointer`}
            >
              <FeaturedImage product={product} />
            </button>
          );
        })}
      </div>
      {products.length > 1 && (
        <PlaybackToggle playing={playing} onToggle={toggle} target="carrusel" className="mx-auto mt-8" />
      )}
    </div>
  );
}

/** «Algunos de Nuestros Favoritos»: carrusel de GET /api/productos/destacados (RF-06, RF-12, RF-25). */
export function FeaturedGrid() {
  const titleId = useId();
  const featured = useAsync(listFeaturedProducts, []);

  useEffect(() => {
    if (featured.status === 'success') track(EVENT_NAMES.viewItemList, { lista: FEATURED_LIST });
  }, [featured.status]);

  return (
    <section aria-labelledby={titleId} className="overflow-x-clip py-16 text-center">
      <h2 id={titleId} className="flex flex-col font-display leading-none">
        <span className="text-2xl md:text-[2.75rem]">Algunos de Nuestros</span>
        <span className="text-4xl md:text-[4rem]">Favoritos</span>
      </h2>
      {featured.status === 'loading' && (
        <Skeleton className="mx-auto mt-10 h-[262px] w-[200px] rounded-(--radius-card) md:h-[342px] md:w-[265px]" />
      )}
      {featured.status === 'error' && (
        <SectionError message="No pudimos cargar los favoritos." onRetry={featured.reload} />
      )}
      {featured.status === 'success' &&
        (featured.data.length ? (
          <FeaturedCarousel products={featured.data} />
        ) : (
          <p className="mt-8 text-lg">Pronto vas a ver aquí nuestras prendas favoritas.</p>
        ))}
    </section>
  );
}
