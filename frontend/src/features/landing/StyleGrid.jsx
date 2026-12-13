import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { HOVER_SCRIM_CLASS } from '@/components/ui/hoverReveal';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { PRESENCE_FADE_CLASS, usePresence } from '@/hooks/usePresence';
import { BELOW_LG_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { prefersReducedMotion } from '@/lib/motion';
import { fadeAcrossKeyframes, layoutBox, slideKeyframes } from './cardMotion';
import { wrapIndex } from './carouselSlots';
import { FEATURED_EASING, FEATURED_TRANSITION_MS } from './FeaturedGrid';
import { useSwipe } from './useSwipe';

// Bajo lg cada paralelogramo mide 407 de los 892 px del lienzo; desde lg la tarjeta más ancha (la columna central)
// ocupa unos dos quintos de la ventana.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 40vw, 46vw';

// Bajo lg, la cascada de paralelogramos del SVG «01 · Home — MÓVIL», cada uno sobre el anterior y sin rótulo visible.
// Se apilan en la única celda de la lista con márgenes en lugar de posición absoluta: así la lista mide hasta la base
// de la última tarjeta y no deja hueco cuando hay menos de cuatro. Van del fondo al frente: la de más adelante queda
// encima, como en el SVG. El SVG tiene cuatro lugares; las colecciones que no caben esperan tapadas por la del fondo
// (BEHIND_CASCADE) y entran al deslizar.
const CASCADE_SLOTS = [
  { z: 'z-1', place: 'max-lg:ml-[573.2px]' },
  { z: 'z-2', place: 'max-lg:mt-[73.6px] max-lg:ml-[299.8px]' },
  { z: 'z-3', place: 'max-lg:mt-[208px] max-lg:ml-[19.2px]' },
  { z: 'z-4', place: 'max-lg:mt-[284.2px] max-lg:-ml-[247px]' },
];
const BEHIND_CASCADE = -1;
const cascadeClass = (position) => {
  const { z, place } = position === BEHIND_CASCADE ? { ...CASCADE_SLOTS[0], z: 'z-0' } : CASCADE_SLOTS[position];
  return `${z} ${place}`;
};

// Desde lg, las cajas del SVG Home: la primera colección alta a la izquierda, la cuarta alta a la derecha y las de en
// medio apiladas al centro, cada rótulo en su lugar del wireframe. Las del centro guardan la proporción 569×333 al crecer
// y fijan el alto de las filas; las filas de 5 y 22 px reproducen el desfase vertical entre ellas y las altas, que se
// estiran a lo que sumen. Con más de cuatro, la última sigue alta a la derecha y el centro apila una tarjeta más por
// cada una: las filas van en --cover-rows y el lugar de cada tarjeta en --cover-row.
const DESKTOP_BOXES = {
  left: { card: 'lg:col-start-1', label: 'lg:left-[8.25px] lg:bottom-[43px]' },
  center: { card: 'lg:col-start-2 lg:aspect-569/333', label: 'lg:left-[38.25px] lg:bottom-[60px]' },
  lastCenter: { card: 'lg:col-start-2 lg:aspect-569/333', label: 'lg:left-[19.25px] lg:bottom-[53px]' },
  right: { card: 'lg:col-start-3', label: 'lg:left-[31.25px] lg:bottom-[43px]' },
};
const WIREFRAME_CARDS = 4;

function desktopGrid(count) {
  const hasRight = count >= WIREFRAME_CARDS;
  const centerCount = Math.max(count - (hasRight ? 2 : 1), 0);
  const sideRow = `1 / span ${Math.max(centerCount * 2, 1)}`;
  const placeOf = (index) => {
    if (index === 0) return { ...DESKTOP_BOXES.left, row: sideRow };
    if (hasRight && index === count - 1) return { ...DESKTOP_BOXES.right, row: sideRow };
    const isLast = index === centerCount;
    return { ...DESKTOP_BOXES[isLast ? 'lastCenter' : 'center'], row: `${index * 2} / span ${isLast ? 2 : 1}` };
  };
  const rows = ['5px', Array(centerCount).fill('auto').join(' 22px '), '5px'].filter(Boolean).join(' ');
  return { rows, placeOf };
}

// Bajo lg el clip-path del paralelogramo recorta el outline del enlace (WCAG 2.4.7): con foco de teclado el li dibuja el
// trazo que sigue la forma recortada y sube sobre la tarjeta que lo tapa en la cascada.
const FOCUS_STROKE_CLASS = 'max-lg:has-focus-visible:z-10 max-lg:has-focus-visible:focus-stroke';

const CARD_CONTROL_CLASS = 'group absolute inset-0 block overflow-hidden border-ink max-lg:[clip-path:var(--clip-collection-card)] lg:border-4';
const CARD_TIMING = { duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING };
// La foto de la ventana ocupa 634 de los 892 px del lienzo móvil.
const WINDOW_IMAGE_SIZES = '72vw';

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

// Quieta hasta que el pulgar la desliza (pedido del 03/12/2026): hacia la izquierda cada colección pasa al lugar siguiente
// de la cascada y la del frente vuelve al fondo; hacia la derecha, al revés.
function useCascadeRotation(count, enabled) {
  const [shift, setShift] = useState(0);
  const swipeHandlers = useSwipe((step) => setShift((current) => wrapIndex(current + step, count)));
  return {
    positionOf: (index) => {
      const slot = enabled ? (index + shift) % count : index;
      return slot < CASCADE_SLOTS.length ? slot : BEHIND_CASCADE;
    },
    listHandlers: enabled ? swipeHandlers : {},
  };
}

// Cada colección se desliza a su caja nueva (FLIP); la que da la vuelta por el extremo de la cascada se desvanece donde
// estaba y reaparece en su lugar nuevo, sin cruzarla. Las cajas son de reposo: se miden tras cancelar el deslizamiento
// en curso.
function useCascadeMotion(positions, animated) {
  const cards = useRef([]);
  const rest = useRef([]);

  useLayoutEffect(() => {
    positions.forEach((position, index) => {
      const card = cards.current[index];
      const before = rest.current[index];
      if (!card || before?.position === position) return;
      card.getAnimations?.().forEach((animation) => animation.cancel());
      const box = layoutBox(card);
      rest.current[index] = { position, box };
      if (!before || !animated) return;
      const keyframes = Math.abs(position - before.position) > 1 ? fadeAcrossKeyframes(before.box, box) : slideKeyframes(before.box, box);
      card.animate?.(keyframes, CARD_TIMING);
    });
  });

  return (index) => (card) => {
    cards.current[index] = card;
  };
}

// Ventana de la colección de la captura del usuario sobre «01 · Home — MÓVIL» (el SVG solo trae la cascada en reposo):
// la foto con marco negro de 4 px centrada sobre la cascada y la X circular en su esquina superior izquierda, en px del
// lienzo de 892 medidos contra las cajas de la cascada. Va en la celda de la cascada para medirse desde su borde superior;
// un toque fuera la cierra, como el fondo del Modal. Aparece y se va con un fundido y un leve zoom, como el Modal; el
// foco vuelve a la tarjeta en cuanto se cierra, sin esperar el fundido.
function CollectionWindow({ card, style, open, onClose }) {
  const { mounted, presenceProps } = usePresence(open);
  const dialogRef = useDialogFocus(open, onClose);
  if (!mounted) return null;
  return (
    <li {...presenceProps} role="none" className={`group pointer-events-none relative z-20 col-start-1 row-start-1 ${PRESENCE_FADE_CLASS}`}>
      <button type="button" aria-label="Cerrar" tabIndex={-1} onClick={onClose} className="pointer-events-auto fixed inset-0 cursor-default" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={style.nombre}
        className="pointer-events-auto absolute inset-x-0 top-[174.4px] mx-auto h-[473.2px] w-[642.4px] transition-[scale] starting:scale-90 group-data-closing:scale-90"
      >
        <div className="absolute top-[-24.4px] left-[-22.4px] z-10 size-[58.5px]">
          {/* El círculo va en un span: la hoja global le da a todo botón el radio del tema. */}
          <button type="button" aria-label="Cerrar" onClick={onClose} className="tap-area block size-full">
            <span className="flex size-full items-center justify-center rounded-full bg-ink text-paper">
              <Icon name="x" className="size-[48px]" />
            </span>
          </button>
        </div>
        <Link to={`/colecciones/${style.slug}`} className="block size-full border-4 border-ink">
          <ResponsiveImage
            source={card.cloudinary_public_id}
            alt={style.nombre}
            width={642}
            height={473}
            sizes={WINDOW_IMAGE_SIZES}
            className="size-full object-cover"
          />
        </Link>
      </div>
    </li>
  );
}

/**
 * «Nuestras Colecciones»: estilos de site.colecciones_portada, cada uno a su página de colección (RF-12). Desde lg cada
 * tarjeta va directo a su colección; bajo lg la cascada rota al deslizarla y tocar una tarjeta abre su ventana.
 */
export function StyleGrid({ cards, styles }) {
  const titleId = useId();
  const styleBySlug = new Map(styles.map((style) => [style.slug, style]));
  const shownCards = cards.filter((card) => styleBySlug.has(card.estilo));
  const belowLg = useMediaQuery(BELOW_LG_QUERY);
  const [reducedMotion] = useState(prefersReducedMotion);
  // Al cerrar la ventana queda su colección: la ventana se desvanece con ella.
  const [collectionWindow, setCollectionWindow] = useState({ index: null, open: false });
  const closeWindow = useCallback(() => setCollectionWindow((current) => ({ ...current, open: false })), []);
  const windowCard = belowLg ? shownCards[collectionWindow.index] : undefined;
  const windowOpen = collectionWindow.open && windowCard !== undefined;
  const { positionOf, listHandlers } = useCascadeRotation(shownCards.length, belowLg && shownCards.length > 1);
  const positions = shownCards.map((_, index) => positionOf(index));
  const registerCard = useCascadeMotion(positions, belowLg && !reducedMotion);
  const grid = desktopGrid(shownCards.length);

  return (
    <section id="colecciones" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center max-lg:pt-[33px]">
      <SleepingCat />
      <h2 id={titleId} className="self-start font-heading text-[70px] leading-none max-lg:mt-[6px] max-lg:ml-[121px] lg:relative lg:mt-[3px] lg:wf-cx-739">
        Nuestras Colecciones
      </h2>
      <ul
        {...(windowOpen ? {} : listHandlers)}
        style={{ '--cover-rows': grid.rows }}
        className="grid max-lg:mt-[50px] max-lg:w-full max-lg:touch-pan-y max-lg:grid-cols-1 max-lg:empty:hidden lg:mt-[44px] lg:mr-[39.4px] lg:ml-[29.6px] lg:w-auto lg:self-stretch lg:grid-cols-[367fr_569fr_367fr] lg:grid-rows-(--cover-rows) lg:gap-x-[34px] lg:gap-y-0"
      >
        {shownCards.map((card, index) => {
          const style = styleBySlug.get(card.estilo);
          const desktop = grid.placeOf(index);
          const content = (
            <>
              <ResponsiveImage
                source={card.cloudinary_public_id}
                alt=""
                width={569}
                height={688}
                sizes={CARD_IMAGE_SIZES}
                className="size-full object-cover transition-transform pointer-fine:group-hover:scale-105 group-active:scale-105"
              />
              <span aria-hidden="true" className={HOVER_SCRIM_CLASS} />
              <span className={`absolute font-heading leading-none text-paper max-lg:sr-only lg:text-[35px] ${desktop.label}`}>
                {style.nombre}
              </span>
            </>
          );
          return (
            <li
              key={card.estilo}
              ref={registerCard(index)}
              style={{ '--cover-row': desktop.row }}
              className={`relative max-lg:col-start-1 max-lg:row-start-1 max-lg:h-[594.4px] max-lg:w-[406.8px] lg:row-(--cover-row) ${FOCUS_STROKE_CLASS} ${cascadeClass(positions[index])} ${desktop.card}`}
            >
              {belowLg ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    // useSwipe anula el clic que dispara el mismo deslizamiento.
                    if (!event.defaultPrevented) setCollectionWindow({ index, open: true });
                  }}
                  className={`${CARD_CONTROL_CLASS} cursor-pointer`}
                >
                  {content}
                </button>
              ) : (
                <Link to={`/colecciones/${style.slug}`} className={CARD_CONTROL_CLASS}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
        {windowCard && (
          <CollectionWindow card={windowCard} style={styleBySlug.get(windowCard.estilo)} open={windowOpen} onClose={closeWindow} />
        )}
      </ul>
    </section>
  );
}
