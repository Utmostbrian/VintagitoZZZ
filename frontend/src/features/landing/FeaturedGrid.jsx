import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { GROW_TRANSITION_CLASS } from '@/components/ui/hoverGrow';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { useMouseHover } from '@/hooks/useMouseHover';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { prefersReducedMotion } from '@/lib/motion';
import { listFeaturedProducts } from '@/services/productService';
import { carouselSlots, isParked, VISIBLE_REACH } from './carouselSlots';

const FEATURED_LIST = 'destacados';

/** Tiempo que cada favorito queda al centro antes de que el carrusel avance solo. */
export const FEATURED_AUTOPLAY_MS = 2500;
export const FEATURED_TRANSITION_MS = 600;
export const FEATURED_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

// Bajo lg: las tres cajas del SVG «01 · Home — MÓVIL» en px del lienzo de 892, con las vecinas giradas sobre su esquina
// superior izquierda (--card-turn) y la sombra de la central. Desde lg: las cinco cajas, recortes, sombras y
// desenfoques del SVG Home (tarjeta central de 266×342 que arranca 127 px a la izquierda del centro). Bajo lg las
// extremas esperan invisibles en la caja de la vecina de su lado: el teclado no enfoca nada fuera de la pantalla
// (WCAG 2.4.11) y la que sale se desvanece donde estaba en vez de desaparecer de golpe. El carril va con zoom
// --carousel-scale: cajas, recortes y sombras crecen con él y cada hueco entre cartas se divide por la escala para
// quedar en sus px del wireframe (45 y 37).
const MOBILE_LEFT_BOX =
  'max-lg:left-[-170px] max-lg:top-[102.87px] max-lg:w-[386.372px] max-lg:h-[498.193px] max-lg:[--card-turn:-12.233deg] max-lg:[filter:drop-shadow(1px_8px_16.5px_rgb(0_0_0/0.25))]';
const MOBILE_RIGHT_BOX =
  'max-lg:left-[226.354px] max-lg:top-[20.82px] max-lg:w-[400px] max-lg:h-[516px] max-lg:[--card-turn:8.303deg] max-lg:[filter:drop-shadow(1px_8px_16.5px_rgb(0_0_0/0.25))]';
const SLOT_CLASSES = {
  [-2]: `z-8 ${MOBILE_LEFT_BOX} max-lg:invisible lg:left-[calc(50%-753px-90px/var(--carousel-scale))] lg:top-[-94px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(-22px_30px_17.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-far-left)]`,
  [-1]: `z-9 ${MOBILE_LEFT_BOX} lg:left-[calc(50%-393px-45px/var(--carousel-scale))] lg:top-[-28px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(-22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-near-left)]`,
  0: 'z-10 [filter:drop-shadow(1px_8px_16.5px_rgb(0_0_0/0.25))] lg:left-[calc(50%-127px)] lg:top-0 lg:w-[266px] lg:h-[342px] lg:[--card-clip:var(--clip-favorite-center)]',
  1: `z-9 ${MOBILE_RIGHT_BOX} lg:left-[calc(50%+139px+37px/var(--carousel-scale))] lg:top-[-38px] lg:w-[266px] lg:h-[404px] lg:[filter:blur(1.5px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-near-right)]`,
  2: `z-8 ${MOBILE_RIGHT_BOX} max-lg:invisible lg:left-[calc(50%+405px+82px/var(--carousel-scale))] lg:top-[-99px] lg:w-[360px] lg:h-[547.5px] lg:[filter:blur(2px)_drop-shadow(22px_32px_16.5px_rgb(0_0_0/0.15))] lg:[--card-clip:var(--clip-favorite-far-right)]`,
};

const SLOT_BASE_CLASS = 'absolute inset-0 lg:inset-auto';
const PARKED_CLASS = 'pointer-events-none opacity-0';
const CARD_CONTROL_CLASS = 'absolute inset-0';
const FADE_IN = [{ opacity: 0 }, { opacity: 1 }];
// Visible mientras se desvanece: bajo lg el lugar al que va la deja con visibility: hidden.
const fadeOutInPlace = (transform) => [
  { transform, opacity: 1, visibility: 'visible' },
  { transform, opacity: 0, visibility: 'visible' },
];

// En el SVG Home el carril mide 1440 px y la carta extrema izquierda arranca 123 px fuera de la pantalla. Con escala k
// esa carta arranca en ancho / 2 − 753·k − 90 (cajas escaladas, huecos fijos); pedir que se corte en la misma
// proporción (−123·k) da k = (ancho − 180) / 1260, que vale 1 en el ancho del wireframe.
const WIREFRAME_FIXED_GAPS = 180;
const WIREFRAME_SCALED_SPAN = 1260;

function useCarouselScale() {
  const trackRef = useRef(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const lane = track.parentElement;
    const applyScale = () => {
      const laneWidth = lane.getBoundingClientRect().width / (lane.currentCSSZoom ?? 1);
      if (laneWidth <= 0) return;
      track.style.setProperty('--carousel-scale', String((laneWidth - WIREFRAME_FIXED_GAPS) / WIREFRAME_SCALED_SPAN));
    };
    applyScale();
    window.addEventListener('resize', applyScale);
    return () => window.removeEventListener('resize', applyScale);
  }, []);

  return trackRef;
}

// El trazo va en un contenedor aparte: un borde o un filtro en la caja recortada quedaría cortado por el clip-path.
const IMAGE_STROKE_CLASS =
  'block size-full [filter:drop-shadow(3px_0_0_var(--color-ink))_drop-shadow(-3px_0_0_var(--color-ink))_drop-shadow(0_3px_0_var(--color-ink))_drop-shadow(0_-3px_0_var(--color-ink))]';

// Hot feature (26/11/2026): desde lg la prenda destacada crece un 30 %, como en la captura del responsable, con la subida
// suave de las tarjetas; bajo lg el SVG móvil ya la dibuja en su tamaño. La escala va en el trazo y no en la carta, para
// no alterar las cajas que mide la FLIP.
const FEATURED_GROWN_CLASS = 'lg:scale-130';

// El giro (bajo lg) y el crecimiento (desde lg) duran lo que el desplazamiento de la carta y no los 200 ms del tema:
// con su propio tiempo la carta llegaba girada a mitad de camino. Con movimiento reducido la hoja global los anula.
const CARD_TURN_TIMING = { transitionDuration: `${FEATURED_TRANSITION_MS}ms`, transitionTimingFunction: FEATURED_EASING };

function FeaturedImage({ product, featured }) {
  return (
    <span
      style={CARD_TURN_TIMING}
      className={`${IMAGE_STROKE_CLASS} ${GROW_TRANSITION_CLASS} origin-top-left rotate-(--card-turn) lg:origin-center ${featured ? FEATURED_GROWN_CLASS : ''}`}
    >
      <span data-card-clip className="block size-full overflow-hidden rounded-(--radius-card) lg:rounded-none lg:[clip-path:var(--card-clip)]">
        <ResponsiveImage
          source={product.imagenes[0]}
          alt=""
          width={360}
          height={548}
          sizes="(min-width: 1024px) 28vw, 266px"
          className="size-full object-cover"
        />
      </span>
    </span>
  );
}

// Esquina y tamaño en px CSS: getBoundingClientRect cuenta el translate que ubica las cartas bajo lg; se mide respecto
// del carril para que el scroll no cuente y se divide por el zoom de la escala, que el navegador vuelve a aplicar.
function layoutBox(element) {
  const card = element.getBoundingClientRect();
  const track = element.parentElement.getBoundingClientRect();
  const zoom = element.currentCSSZoom ?? 1;
  return {
    x: (card.left - track.left) / zoom,
    y: (card.top - track.top) / zoom,
    width: card.width / zoom,
    height: card.height / zoom,
  };
}

// Caja que se veía cuando el cambio interrumpe otro: el translate en curso ya se mide sobre la caja nueva, así que se
// traslada a la caja de reposo anterior; el tamaño animado ya es el que se veía.
function visualBox(restBefore, live, rest) {
  return { x: restBefore.x + live.x - rest.x, y: restBefore.y + live.y - rest.y, width: live.width, height: live.height };
}

// FLIP: cada carta arranca en su caja anterior y llega a la del wireframe moviéndose con translate y cambiando su
// tamaño real, sin scale: el trazo de 3 px y el recorte nunca se estiran. La que deja de verse (estacionada, o extrema
// bajo lg) se desvanece quieta donde estaba; la que no se veía o salta más de un lugar aparece con un fundido.
function cardKeyframes(before, after) {
  const measured = before.box.width > 0 && after.box.width > 0;
  const start = `translate(${before.box.x - after.box.x}px, ${before.box.y - after.box.y}px)`;
  if (!after.shown) return before.shown && measured ? fadeOutInPlace(start) : null;
  if (!before.shown || Math.abs(after.offset - before.offset) > 1 || !measured) return FADE_IN;
  return [
    { transform: start, width: `${before.box.width}px`, height: `${before.box.height}px` },
    { transform: 'none', width: `${after.box.width}px`, height: `${after.box.height}px` },
  ];
}
// Visible en reposo: ni estacionada ni oculta por el ancho (las extremas bajo lg).
const isShown = (element, offset) => !isParked(offset) && getComputedStyle(element).visibility !== 'hidden';
const resizes = (keyframes) => keyframes?.[0].width !== undefined;

const CARD_TIMING = { duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING };
const clipOf = (card) => card.querySelector('[data-card-clip]');

// El recorte acompaña a la caja, que cambia de tamaño con la misma curva: pasa de su forma anterior a la nueva.
function animateClip(clip, fromPath) {
  const toPath = getComputedStyle(clip).clipPath;
  if (!fromPath?.startsWith('path(') || !toPath.startsWith('path(') || fromPath === toPath) return;
  clip.animate?.([{ clipPath: fromPath }, { clipPath: toPath }], CARD_TIMING);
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
      const running = element.getAnimations?.() ?? [];
      const live = moved && running.length ? layoutBox(element) : undefined;
      const clip = clipOf(element);
      if (moved) [...running, ...(clip.getAnimations?.() ?? [])].forEach((animation) => animation.cancel());
      // A mitad de un cambio la caja medida trae el transform de la animación y la visibilidad la del fundido: valen las
      // de reposo ya guardadas. En la primera medida no hay nada guardado y lo que corre es solo una transición CSS.
      const animating = before && element.getAnimations?.().length;
      const box = animating ? before.box : layoutBox(element);
      const shown = animating ? before.shown : isShown(element, offset);
      const clipPath = before && clip.getAnimations?.().length ? before.clipPath : getComputedStyle(clip).clipPath;
      if (moved && !reducedMotion) {
        const origin = live ? visualBox(before.box, live, box) : before.box;
        const keyframes = cardKeyframes({ ...before, box: origin }, { box, offset, shown });
        if (keyframes) element.animate?.(keyframes, CARD_TIMING);
        if (resizes(keyframes)) animateClip(clip, before.clipPath);
      }
      current.set(id, { box, offset, clipPath, shown });
    }
    previous.current = current;
  });

  // Las posiciones son fracciones del ancho y un cambio de tamaño no provoca render: sin medir de nuevo, el cambio
  // siguiente arrancaría desde las cajas del ancho anterior. Un cambio de alto solo (la barra de direcciones del
  // móvil) no mueve ninguna caja y no corta la animación en curso. Se escucha desde el commit, no tras el pintado,
  // para no perder un cambio de tamaño que llegue justo después de montar.
  useLayoutEffect(() => {
    let measuredWidth = window.innerWidth;
    const remeasure = () => {
      if (window.innerWidth === measuredWidth) return;
      measuredWidth = window.innerWidth;
      for (const [id, saved] of previous.current) {
        const element = cards.current.get(id);
        if (!element) continue;
        [...(element.getAnimations?.() ?? []), ...(clipOf(element).getAnimations?.() ?? [])].forEach((animation) => animation.finish());
        saved.box = layoutBox(element);
        // Al cruzar lg las extremas pasan a verse o a ocultarse.
        saved.shown = isShown(element, saved.offset);
      }
    };
    window.addEventListener('resize', remeasure);
    return () => window.removeEventListener('resize', remeasure);
  }, []);

  return (id) => (element) => {
    if (element) cards.current.set(id, element);
    else cards.current.delete(id);
  };
}

function useAutoplay(count, setActive, reducedMotion) {
  const [hovered, hoverHandlers] = useMouseHover();
  const [focused, setFocused] = useState(false);
  const interrupted = hovered || focused;

  useEffect(() => {
    if (reducedMotion || interrupted || count < 2) return undefined;
    const timer = setInterval(() => setActive((current) => (current + 1) % count), FEATURED_AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [reducedMotion, interrupted, count, setActive]);

  // Se detiene solo con el cursor encima (pedido del responsable, 24/11/2026) o con foco de teclado, que la rotación
  // perdería al desmontar el enlace central (WCAG 2.2.2). El foco que deja un clic o un toque no la detiene.
  const interruptionHandlers = {
    ...hoverHandlers,
    onFocus: (event) => setFocused(event.target.matches(':focus-visible')),
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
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
  // Antes que las transiciones: la escala tiene que estar puesta cuando ellas miden las cajas, al montar y al cambiar
  // el ancho de la ventana.
  const trackRef = useCarouselScale();
  const registerCard = useCardTransitions(slots, reducedMotion);
  const centerLinkRef = useRef(null);
  const focusCenterOnMove = useRef(false);

  // El botón de la tarjeta lateral activada se desmonta al pasar al centro como enlace; el foco lo sigue (WCAG 2.4.3).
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
      className="relative w-full"
    >
      {/* Desde lg la tarjeta central crece un 30 % desde su centro y sube un 15 % del alto del carril (51 px): el margen
          superior suma esa subida para que no tape el título. */}
      <div
        ref={trackRef}
        className="relative mx-auto [--carousel-scale:1] max-lg:mt-[25px] max-lg:ml-[212px] max-lg:h-[582px] max-lg:w-[451px] lg:mt-[calc(28px/var(--carousel-scale)+51px)] lg:mb-[calc(111.5px-111.5px/var(--carousel-scale))] lg:h-[342px] lg:w-full lg:[zoom:var(--carousel-scale)]"
      >
        {slots.map(({ index, offset, id }) => {
          const product = products[index];
          const parked = isParked(offset);
          const slotClass = parked ? `${SLOT_CLASSES[Math.sign(offset) * VISIBLE_REACH]} ${PARKED_CLASS}` : SLOT_CLASSES[offset];
          return (
            <div key={id} ref={registerCard(id)} inert={parked} className={`${SLOT_BASE_CLASS} ${slotClass}`}>
              <FeaturedImage product={product} featured={offset === 0} />
              {offset === 0 ? (
                <Link
                  ref={centerLinkRef}
                  to={productHref(location, product._id)}
                  aria-current
                  aria-label={product.titulo}
                  onClick={() => track(EVENT_NAMES.selectItem, { product, listName: FEATURED_LIST, position: index })}
                  className={CARD_CONTROL_CLASS}
                />
              ) : (
                <button
                  type="button"
                  aria-label={`Ver ${product.titulo}`}
                  onClick={() => bringToCenter(index)}
                  className={`${CARD_CONTROL_CLASS} cursor-pointer`}
                />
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
    if (featured.status === 'success') track(EVENT_NAMES.viewItemList, { products: featured.data, listName: FEATURED_LIST });
  }, [featured.status, featured.data]);

  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center text-center max-lg:pt-[80px] lg:pt-[57px]">
      <h2 id={titleId} className="flex flex-col items-center font-heading leading-none lg:relative lg:self-start lg:wf-cx-739">
        {/* Desde lg cada línea conserva el interlineado de text-2xl y text-4xl con que se alineó al SVG Home. */}
        <span className="max-lg:text-[70px] lg:text-[50px] lg:leading-(--text-2xl--line-height)">Algunos de Nuestros</span>
        {/* En el SVG Home «Favoritos» se centra en x 723,5, sobre la tarjeta central, 15,5 px a la izquierda de la línea de arriba. */}
        <span className="text-[70px] max-lg:-mt-[9px] lg:mt-[8px] lg:-translate-x-[15.5px] lg:leading-(--text-4xl--line-height)">Favoritos</span>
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
