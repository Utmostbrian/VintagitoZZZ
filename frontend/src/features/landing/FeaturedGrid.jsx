import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { listFeaturedProducts } from '@/services/productService';
import { carouselSlots } from './carouselSlots';
import { PlaybackToggle } from './PlaybackToggle';

const FEATURED_LIST = 'destacados';

/** Tiempo que cada favorito queda al centro antes de que el carrusel avance solo. */
export const FEATURED_AUTOPLAY_MS = 4000;

// Bajo lg: tarjeta central con una vecina asomando a cada lado. Desde lg: las cinco cajas, recortes, sombras y
// desenfoques del SVG Home (tarjeta central de 266×342 en x=593); las extremas se ocultan bajo lg para que el
// teclado no enfoque nada fuera de la pantalla (WCAG 2.4.11).
const SLOT_CLASSES = {
  [-2]: 'z-8 max-lg:hidden lg:-left-[calc(123/1440*100%)] lg:top-[-94px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(-22px_30px_17.5px_rgb(0_0_0/0.15))] *:lg:[clip-path:var(--clip-favorite-far-left)]',
  [-1]: 'z-9 -translate-x-[118%] lg:wf-x-282 lg:top-[-28px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(-22px_32px_16.5px_rgb(0_0_0/0.15))] *:lg:[clip-path:var(--clip-favorite-near-left)]',
  0: 'z-10 lg:wf-x-593 lg:top-0 lg:w-[266px] lg:h-[342px] lg:[filter:drop-shadow(1px_8px_16.5px_rgb(0_0_0/0.25))] *:lg:[clip-path:var(--clip-favorite-center)]',
  1: 'z-9 translate-x-[118%] lg:wf-x-896 lg:top-[-38px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] *:lg:[clip-path:var(--clip-favorite-near-right)]',
  2: 'z-8 max-lg:hidden lg:wf-x-1207 lg:top-[-99px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] *:lg:[clip-path:var(--clip-favorite-far-right)]',
};

const SLOT_BASE_CLASS =
  'absolute inset-0 transition-[translate,left,top,width,height,filter] duration-500 motion-reduce:transition-none lg:inset-auto lg:translate-x-0 *:block *:size-full *:overflow-hidden *:rounded-(--radius-card) *:transition-[clip-path] *:duration-500 *:lg:rounded-none';

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function FeaturedImage({ product }) {
  return (
    <span>
      <ResponsiveImage
        source={product.imagenes[0]}
        alt={product.titulo}
        width={360}
        height={548}
        sizes="(min-width: 1024px) 360px, 266px"
        className="size-full object-cover"
      />
    </span>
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
    <div {...interruptionHandlers} className="relative w-full">
      <div className="relative mx-auto mt-10 h-[262px] w-[200px] md:h-[342px] md:w-[266px] lg:mt-[28px] lg:h-[342px] lg:w-full">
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
        <PlaybackToggle
          playing={playing}
          onToggle={toggle}
          target="carrusel"
          className="mx-auto mt-8 lg:absolute lg:top-[397px] lg:mt-0 lg:wf-x-704"
        />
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
    <section aria-labelledby={titleId} className="flex flex-col items-center py-16 text-center lg:pt-[57px] lg:pb-0">
      <h2 id={titleId} className="flex flex-col items-center font-heading leading-none lg:self-start lg:wf-ml-522">
        <span className="text-2xl md:text-[50px]">Algunos de Nuestros</span>
        <span className="text-4xl md:text-[70px] lg:mt-[8px]">Favoritos</span>
      </h2>
      <AsyncStatus status={featured.status} errorText="No pudimos cargar los favoritos." />
      {featured.status === 'success' &&
        (featured.data.length ? (
          <FeaturedCarousel products={featured.data} />
        ) : (
          <p className="mt-8 text-lg">Pronto vas a ver aquí nuestras prendas favoritas.</p>
        ))}
    </section>
  );
}
