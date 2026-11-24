import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { listFeaturedProducts } from '@/services/productService';
import { carouselSlots } from './carouselSlots';

const FEATURED_LIST = 'destacados';

/** Tiempo que cada favorito queda al centro antes de que el carrusel avance solo. */
export const FEATURED_AUTOPLAY_MS = 2500;
export const FEATURED_TRANSITION_MS = 600;
export const FEATURED_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CARD_TILT_DEG = 5;
export const CARD_DIP_SCALE = 0.96;

// Bajo lg: tarjeta central con una vecina asomando a cada lado. Desde lg: las cinco cajas, recortes, sombras y
// desenfoques del SVG Home (tarjeta central de 266×342 en x=593); las extremas se ocultan bajo lg para que el
// teclado no enfoque nada fuera de la pantalla (WCAG 2.4.11).
const SLOT_CLASSES = {
  [-2]: 'z-8 max-lg:hidden lg:-left-[calc(123/1440*100%)] lg:top-[-94px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(-22px_30px_17.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-far-left)]',
  [-1]: 'z-9 -translate-x-[118%] lg:wf-x-282 lg:top-[-28px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(-22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-near-left)]',
  0: 'z-10 lg:wf-x-593 lg:top-0 lg:w-[266px] lg:h-[342px] lg:[filter:drop-shadow(1px_8px_16.5px_rgb(0_0_0/0.25))] lg:[--card-clip:var(--clip-favorite-center)]',
  1: 'z-9 translate-x-[118%] lg:wf-x-896 lg:top-[-38px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-near-right)]',
  2: 'z-8 max-lg:hidden lg:wf-x-1207 lg:top-[-99px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-far-right)]',
};

const SLOT_BASE_CLASS = 'absolute inset-0 lg:inset-auto lg:translate-x-0';
const CARD_CONTROL_CLASS = 'block size-full';

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function FeaturedImage({ product }) {
  return (
    <span className="block size-full overflow-hidden rounded-(--radius-card) transition-[clip-path] duration-(--card-ms) ease-(--card-ease) lg:rounded-none lg:[clip-path:var(--card-clip)]">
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

// getBoundingClientRect cuenta el translate que ubica las cartas bajo lg; se mide respecto del carril para que el
// scroll no cuente y se divide por el zoom de la escala, que el transform vuelve a aplicar.
function layoutBox(element) {
  const card = element.getBoundingClientRect();
  const track = element.parentElement.getBoundingClientRect();
  const zoom = element.currentCSSZoom ?? 1;
  return {
    x: (card.left - track.left + card.width / 2) / zoom,
    y: (card.top - track.top + card.height / 2) / zoom,
    width: card.width,
    height: card.height,
  };
}

// FLIP: cada carta arranca dibujada en su caja anterior y vuelve a la del wireframe solo con transform, así el
// giro y la escala existen durante el cambio y en reposo no queda ninguna transformación.
function cardKeyframes(before, after, offset) {
  const wrapsAround = Math.abs(offset - before.offset) > 1;
  if (wrapsAround || !before.box.width || !after.width) return [{ opacity: 0 }, { opacity: 1 }];
  const dx = before.box.x - after.x;
  const dy = before.box.y - after.y;
  const scaleX = before.box.width / after.width;
  const scaleY = before.box.height / after.height;
  const tilt = offset === 0 ? 0 : Math.sign(offset - before.offset) * CARD_TILT_DEG;
  const dip = (scale) => ((scale + 1) / 2) * CARD_DIP_SCALE;
  const halfway = `translate(${dx / 2}px, ${dy / 2}px) rotate(${tilt}deg) scale(${dip(scaleX)}, ${dip(scaleY)})`;
  return [
    { transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})` },
    { transform: halfway, offset: 0.5 },
    { transform: 'none' },
  ];
}

function useCardTransitions(slots, reducedMotion) {
  const cards = useRef(new Map());
  const previous = useRef(new Map());

  useLayoutEffect(() => {
    const current = new Map();
    for (const { id, offset } of slots) {
      const element = cards.current.get(id);
      if (!element) continue;
      const before = previous.current.get(id);
      const moved = before !== undefined && before.offset !== offset;
      if (moved) element.getAnimations?.().forEach((animation) => animation.cancel());
      // A mitad de un cambio la caja medida trae el transform de la animación: vale la de reposo ya guardada.
      const box = element.getAnimations?.().length ? before.box : layoutBox(element);
      if (moved && !reducedMotion) {
        const timing = { duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING };
        element.animate?.(cardKeyframes(before, box, offset), timing);
      }
      current.set(id, { box, offset });
    }
    previous.current = current;
  });

  return (id) => (element) => {
    if (element) cards.current.set(id, element);
    else cards.current.delete(id);
  };
}

function useAutoplay(count, setActive, reducedMotion) {
  const [interrupted, setInterrupted] = useState(false);

  useEffect(() => {
    if (reducedMotion || interrupted || count < 2) return undefined;
    const timer = setInterval(() => setActive((current) => (current + 1) % count), FEATURED_AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [reducedMotion, interrupted, count, setActive]);

  // El patrón de carrusel de WAI-ARIA detiene la rotación mientras el puntero o el foco están dentro.
  const interruptionHandlers = {
    onMouseEnter: () => setInterrupted(true),
    onMouseLeave: () => setInterrupted(false),
    onFocus: () => setInterrupted(true),
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setInterrupted(false);
    },
  };
  return interruptionHandlers;
}

function FeaturedCarousel({ products }) {
  const location = useLocation();
  const [active, setActive] = useState(0);
  const [reducedMotion] = useState(prefersReducedMotion);
  const interruptionHandlers = useAutoplay(products.length, setActive, reducedMotion);
  const slots = carouselSlots(products.length, active).map((slot) => ({ ...slot, id: products[slot.index]._id }));
  const registerCard = useCardTransitions(slots, reducedMotion);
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
    <div
      {...interruptionHandlers}
      style={{ '--card-ms': `${FEATURED_TRANSITION_MS}ms`, '--card-ease': FEATURED_EASING }}
      className="relative w-full"
    >
      <div className="relative mx-auto mt-10 h-[262px] w-[200px] md:h-[342px] md:w-[266px] lg:mt-[28px] lg:h-[342px] lg:w-full">
        {slots.map(({ index, offset, id }) => {
          const product = products[index];
          return (
            <div key={id} ref={registerCard(id)} className={`${SLOT_BASE_CLASS} ${SLOT_CLASSES[offset]}`}>
              {offset === 0 ? (
                <Link
                  ref={centerLinkRef}
                  to={productHref(location, product._id)}
                  aria-current
                  onClick={() => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: FEATURED_LIST, posicion: index })}
                  className={CARD_CONTROL_CLASS}
                >
                  <FeaturedImage product={product} />
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={`Ver ${product.titulo}`}
                  onClick={() => bringToCenter(index)}
                  className={`${CARD_CONTROL_CLASS} cursor-pointer`}
                >
                  <FeaturedImage product={product} />
                </button>
              )}
            </div>
          );
        })}
      </div>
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
    <section aria-labelledby={titleId} className="flex flex-col items-center py-16 text-center lg:mx-auto lg:max-w-canvas lg:pt-[57px] lg:pb-0">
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
