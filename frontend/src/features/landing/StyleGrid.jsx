import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { HOVER_SCRIM_CLASS } from '@/components/ui/hoverReveal';
import { useAutoplay } from '@/hooks/useAutoplay';
import { prefersReducedMotion } from '@/lib/motion';
import { FADE_IN, layoutBox, slideKeyframes } from './cardMotion';

// Bajo lg cada paralelogramo mide 407 de los 892 px del lienzo; desde lg la tarjeta más ancha (la columna central)
// ocupa unos dos quintos de la ventana.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 40vw, 46vw';

// Bajo lg, la cascada de paralelogramos del SVG «01 · Home — MÓVIL», cada uno sobre el anterior y sin rótulo visible.
// Se apilan en la única celda de la lista con márgenes en lugar de posición absoluta: así la lista mide hasta la base
// de la última tarjeta y no deja hueco cuando hay menos de cuatro.
// Desde lg, las cajas del SVG Home: dos tarjetas altas a los costados y dos apiladas al centro, cada rótulo en su
// lugar del wireframe. Las del centro guardan la proporción 569×333 al crecer y fijan el alto de las filas; las filas
// de 5 y 22 px reproducen el desfase vertical entre ellas y las altas, que se estiran a lo que sumen.
// Van del fondo al frente de la cascada: la de más adelante queda encima, como en el SVG.
const CARD_LAYOUTS = [
  { card: 'z-1 max-lg:ml-[573.2px] lg:col-start-1 lg:row-span-4 lg:row-start-1', label: 'lg:left-[8.25px] lg:bottom-[43px]' },
  { card: 'z-2 max-lg:mt-[73.6px] max-lg:ml-[299.8px] lg:col-start-2 lg:row-start-2 lg:aspect-569/333', label: 'lg:left-[38.25px] lg:bottom-[60px]' },
  {
    card: 'z-3 max-lg:mt-[208px] max-lg:ml-[19.2px] lg:col-start-2 lg:row-span-2 lg:row-start-4 lg:aspect-569/333',
    label: 'lg:left-[19.25px] lg:bottom-[53px]',
  },
  { card: 'z-4 max-lg:mt-[284.2px] max-lg:-ml-[247px] lg:col-start-3 lg:row-span-4 lg:row-start-1', label: 'lg:left-[31.25px] lg:bottom-[43px]' },
];

// Bajo lg el clip-path del paralelogramo recorta el outline del enlace (WCAG 2.4.7): con foco de teclado el li dibuja el
// trazo que sigue la forma recortada y sube sobre la tarjeta que lo tapa en la cascada.
const FOCUS_STROKE_CLASS = 'max-lg:has-focus-visible:z-10 max-lg:has-focus-visible:focus-stroke';

function SleepingCat() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative aspect-516/420 max-lg:w-[447px] lg:-mt-[21px] lg:w-[516px] lg:self-start lg:wf-cx-715"
    >
      <div className="absolute inset-x-0 top-0 aspect-square">
        <span className="absolute top-[74%] left-[9.1%] h-[4.46%] w-[71.7%] bg-[radial-gradient(closest-side,var(--color-line),transparent)]" />
        <img src="/assets/mascot/gato-acostado.webp" alt="" width="516" height="516" loading="lazy" className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}

// El tiempo y la curva del tema, los mismos de las transiciones del carrusel de Categorías; con movimiento reducido la
// hoja global los deja en 0,01 ms.
function themeTiming(element) {
  const { transitionDuration, transitionTimingFunction } = getComputedStyle(element);
  return { duration: parseFloat(transitionDuration) * 1000, easing: transitionTimingFunction };
}

const linksOf = (list) => [...list.querySelectorAll(':scope > li > a')];
const isModifiedClick = (event) => event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Lugar de cada tarjeta en la cascada (0 al fondo, count − 1 al frente): avanzar lleva cada una al lugar siguiente y la
 * del frente al fondo. Cada cambio se anima con FLIP sobre el enlace, que va absoluto en su li: las cajas se toman justo
 * antes del cambio, así el scroll, el ancho de la ventana o una animación a medias no dejan medidas viejas.
 */
function useCascade(count, reducedMotion) {
  const navigate = useNavigate();
  const listRef = useRef(null);
  const departure = useRef(null);
  const committedShift = useRef(0);
  const [shift, setShift] = useState(0);
  const [opening, setOpening] = useState(null);
  const slotOf = (index, cascadeShift = shift) => (index + cascadeShift) % count;

  const recordDeparture = useCallback(() => {
    const list = listRef.current;
    departure.current = linksOf(list).map((link) => layoutBox(link, list));
  }, []);

  const advance = useCallback(() => {
    recordDeparture();
    setShift((current) => (current + 1) % count);
  }, [count, recordDeparture]);

  const bringToFront = (index, href) => {
    recordDeparture();
    setOpening({ index, href });
    setShift((count - 1 - index + count) % count);
  };

  useLayoutEffect(() => {
    const before = departure.current;
    const previousShift = committedShift.current;
    departure.current = null;
    committedShift.current = shift;
    if (!before) return;
    const list = listRef.current;
    const animations = linksOf(list).map((link, index) => {
      link.getAnimations?.().forEach((animation) => animation.cancel());
      if (reducedMotion || !link.animate) return null;
      // La que salta del frente al fondo aparece con un fundido en vez de cruzar la cascada, como en Categorías.
      const wrapped = slotOf(index) < slotOf(index, previousShift);
      const keyframes = wrapped ? FADE_IN : slideKeyframes(before[index], layoutBox(link, list));
      return link.animate(keyframes, themeTiming(link));
    });
    if (!opening) return;
    const arrival = animations[opening.index];
    if (arrival) arrival.finished.then(() => navigate(opening.href), () => {});
    else navigate(opening.href);
  });

  return { listRef, slotOf, advance, bringToFront, opening };
}

/**
 * «Nuestras Colecciones»: estilos de site.colecciones_portada, cada uno a su página de colección (RF-12). La cascada
 * rota sola como el carrusel de Categorías; la que se toca pasa al frente y al llegar abre su colección.
 */
export function StyleGrid({ cards, styles }) {
  const titleId = useId();
  const styleBySlug = new Map(styles.map((style) => [style.slug, style]));
  const shownCards = cards.filter((card) => styleBySlug.has(card.estilo));
  const [reducedMotion] = useState(prefersReducedMotion);
  const { listRef, slotOf, advance, bringToFront, opening } = useCascade(shownCards.length, reducedMotion);
  const interruptionHandlers = useAutoplay(advance, !reducedMotion && !opening && shownCards.length > 1);
  const frontSlot = shownCards.length - 1;

  return (
    <section id="colecciones" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center max-lg:pt-[33px]">
      <SleepingCat />
      <h2 id={titleId} className="self-start font-heading text-[70px] leading-none max-lg:mt-[6px] max-lg:ml-[121px] lg:relative lg:mt-[3px] lg:wf-cx-739">
        Nuestras Colecciones
      </h2>
      <ul
        ref={listRef}
        {...interruptionHandlers}
        className="grid max-lg:mt-[50px] max-lg:w-full max-lg:grid-cols-1 max-lg:empty:hidden lg:mt-[44px] lg:mr-[39.4px] lg:ml-[29.6px] lg:w-auto lg:self-stretch lg:grid-cols-[367fr_569fr_367fr] lg:grid-rows-[5px_auto_22px_auto_5px] lg:gap-x-[34px] lg:gap-y-0"
      >
        {shownCards.map((card, index) => {
          const style = styleBySlug.get(card.estilo);
          const slot = slotOf(index);
          const layout = CARD_LAYOUTS[slot % CARD_LAYOUTS.length];
          const href = `/colecciones/${style.slug}`;
          const openFromFront = (event) => {
            if (slot === frontSlot || reducedMotion || isModifiedClick(event)) return;
            event.preventDefault();
            bringToFront(index, href);
          };
          return (
            <li key={card.estilo} className={`relative max-lg:col-start-1 max-lg:row-start-1 max-lg:h-[594.4px] max-lg:w-[406.8px] ${FOCUS_STROKE_CLASS} ${layout.card}`}>
              <Link
                to={href}
                onClick={openFromFront}
                className="group absolute inset-0 block overflow-hidden border-ink max-lg:[clip-path:var(--clip-collection-card)] lg:border-4"
              >
                <ResponsiveImage
                  source={card.cloudinary_public_id}
                  alt=""
                  width={569}
                  height={688}
                  sizes={CARD_IMAGE_SIZES}
                  className="size-full object-cover transition-transform pointer-fine:group-hover:scale-105 group-active:scale-105"
                />
                <span aria-hidden="true" className={HOVER_SCRIM_CLASS} />
                <span className={`absolute font-heading leading-none text-paper max-lg:sr-only lg:text-[35px] ${layout.label}`}>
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
