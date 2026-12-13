import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { HOVER_GROW_CLASS } from '@/components/ui/hoverGrow';
import { HOVER_REVEAL_CLASS, HOVER_SCRIM_CLASS } from '@/components/ui/hoverReveal';
import { useAsync } from '@/hooks/useAsync';
import { BELOW_LG_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { listGarmentTypes } from '@/services/productService';
import { carouselSlots, wrapIndex } from './carouselSlots';
import { useSwipe } from './useSwipe';

// Bajo lg la tarjeta central ocupa 500 de los 892 px del lienzo; desde lg, una de las cuatro columnas fluidas.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 21vw, 56vw';

// Bajo lg, las cajas del SVG «01 · Home — MÓVIL»: la categoría activa al centro (500×650 en x 196) y sus vecinas
// asomando a los lados. Cada vecina es la caja central llevada a la suya con translate y scale desde su esquina superior
// izquierda: así el cambio de lugar se anima solo con transform y opacity (DISENO.md §Movimiento).
const CENTER_BOX_CLASS =
  'max-lg:absolute max-lg:top-0 max-lg:left-[196px] max-lg:h-[650px] max-lg:w-[500px] max-lg:origin-top-left';
const SLOT_BOXES = {
  [-1]: 'max-lg:translate-x-[calc(-313px_-_196px)] max-lg:translate-y-[29px] max-lg:scale-x-[calc(454/500)] max-lg:scale-y-[calc(588/650)]',
  0: '',
  1: 'max-lg:translate-x-[calc(751px_-_196px)] max-lg:translate-y-[31px] max-lg:scale-x-[calc(458/500)] max-lg:scale-y-[calc(594/650)]',
};
const SLOT_OPACITY = { [-1]: 'max-lg:opacity-80', 0: '', 1: 'max-lg:opacity-70' };
// Las que no asoman esperan ocultas en la caja de la vecina de su lado, por donde van a entrar.
const PARKED_CLASS = 'max-lg:invisible max-lg:opacity-0';
const SLIDE_CLASS = 'max-lg:transition-[translate,scale,opacity,visibility]';
const FADE_CLASS = 'max-lg:transition-[opacity,visibility]';
const isPeeking = (offset) => Math.abs(offset) <= 1;

// La que se va se desvanece quieta en la caja donde estaba; la que llega aparece con un fundido en la suya. Entre
// lugares vecinos se desliza; la que salta más de uno (vuelta del loop o tramo lejano) cambia de caja sin deslizarse
// para no cruzar la pantalla y, si sigue a la vista, entra con un fundido (useFadeInOnSideSwap).
function slotClass(offset, previousOffset) {
  const wasPeeking = isPeeking(previousOffset);
  if (!isPeeking(offset)) {
    const box = SLOT_BOXES[wasPeeking ? previousOffset : Math.sign(offset)];
    return `${box} ${PARKED_CLASS} ${FADE_CLASS}`;
  }
  const slides = wasPeeking && Math.abs(offset - previousOffset) <= 1;
  return `${SLOT_BOXES[offset]} ${SLOT_OPACITY[offset]} ${slides ? SLIDE_CLASS : FADE_CLASS}`;
}

const swapsSides = (offset, previousOffset) =>
  isPeeking(offset) && isPeeking(previousOffset) && Math.abs(offset - previousOffset) > 1;

// Al pasar de un lado al otro la opacidad apenas cambia (de 0,7 a 0,8): sin esto la tarjeta saltaría de golpe. Dura lo
// que la transición CSS de la tarjeta, así con movimiento reducido y desde lg (sin transición) es instantáneo.
function useFadeInOnSideSwap(offset, previousOffset) {
  const cardRef = useRef(null);
  const lastOffset = useRef(offset);
  useLayoutEffect(() => {
    if (lastOffset.current === offset) return;
    lastOffset.current = offset;
    if (!swapsSides(offset, previousOffset)) return;
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(cardRef.current);
    const timing = { duration: parseFloat(transitionDuration) * 1000 || 0, easing: transitionTimingFunction || 'linear' };
    cardRef.current.animate?.([{ opacity: 0, offset: 0 }], timing);
  }, [offset, previousOffset]);
  return cardRef;
}

function CategoryCard({ card, type, offset, previousOffset }) {
  const cardRef = useFadeInOnSideSwap(offset, previousOffset);
  return (
    <li ref={cardRef} className={`${CENTER_BOX_CLASS} ${slotClass(offset, previousOffset)}`}>
      <Link
        to={`/catalogo?tipo=${type.slug}`}
        className={`group relative block overflow-hidden border-4 border-ink max-lg:size-full lg:aspect-266/342 ${HOVER_GROW_CLASS}`}
      >
        <ResponsiveImage
          source={card.cloudinary_public_id}
          alt=""
          width={266}
          height={342}
          sizes={CARD_IMAGE_SIZES}
          className="size-full object-cover"
        />
        <span aria-hidden="true" className={HOVER_SCRIM_CLASS} />
        <span className="absolute inset-0 flex flex-col justify-end text-paper max-lg:items-start max-lg:pb-[10px] max-lg:pl-[23px] lg:items-center lg:gap-[8px] lg:pb-[14px]">
          <span className={`font-heading leading-none transition-opacity max-lg:text-[70px] lg:text-[30px] ${offset === 0 ? '' : 'max-lg:opacity-0'}`}>
            {type.nombre}
          </span>
          <span className={`leading-none font-semibold underline decoration-2 underline-offset-[5px] max-lg:sr-only lg:mr-[1.75px] lg:text-[18px] ${HOVER_REVEAL_CLASS}`}>
            Ver más
          </span>
        </span>
      </Link>
    </li>
  );
}

// Bajo lg, un tramo por categoría: el negro marca la que está al centro y cada tramo la trae (alternativa al gesto).
function ProgressSteps({ types, active, onSelect }) {
  return (
    <div role="group" aria-label="Elegir categoría" className="mt-[58px] flex h-[7px] w-[188px] lg:hidden">
      {types.map((type, index) => (
        <button
          key={type.slug}
          type="button"
          aria-pressed={index === active}
          aria-label={`Mostrar ${type.nombre}`}
          onClick={() => onSelect(index)}
          className="tap-area flex-1 cursor-pointer [--tap-width:100%]"
        >
          <span className={`block size-full transition-colors ${index === active ? 'bg-ink' : 'bg-progress-track'}`} />
        </button>
      ))}
    </div>
  );
}

function useLoopPosition(count) {
  const [position, setPosition] = useState({ active: 0, previous: 0 });
  const moveTo = (index) => setPosition((current) => ({ active: index, previous: current.active }));
  const moveBy = (direction) =>
    setPosition((current) => ({ active: wrapIndex(current.active + direction, count), previous: current.active }));
  return { ...position, moveTo, moveBy };
}

/**
 * «Nuestras Categorías»: tarjetas de site.categorias_portada que abren el catálogo filtrado por tipo (RF-12).
 * Bajo lg, carrusel en loop del SVG «01 · Home — MÓVIL» que se desliza con el dedo. Desde lg, cuatro columnas fluidas
 * con los márgenes (99 y 98 px) y el hueco (59,5 px) del SVG Home; las tarjetas crecen con la ventana y guardan la
 * proporción 266×342.
 */
export function CategoryGrid({ cards }) {
  const titleId = useId();
  const types = useAsync(listGarmentTypes, []);
  const typeBySlug = new Map((types.data ?? []).map((type) => [type.slug, type]));
  const shownCards = cards.filter((card) => typeBySlug.has(card.tipo));
  const { active, previous, moveTo, moveBy } = useLoopPosition(shownCards.length);
  // Desde lg son cuatro columnas fijas: el gesto horizontal queda para el atrás/adelante del navegador.
  const swipeHandlers = useSwipe(moveBy);
  const listHandlers = useMediaQuery(BELOW_LG_QUERY) ? swipeHandlers : {};
  const slots = carouselSlots(shownCards.length, active);
  const slotsBefore = carouselSlots(shownCards.length, previous);

  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center pt-[151px]">
      <h2 id={titleId} className="font-heading text-[70px] leading-none max-lg:ml-[183px] max-lg:self-start">
        Nuestras Categorías
      </h2>
      <AsyncStatus status={types.status} errorText="No pudimos cargar las categorías." />
      {types.status === 'success' && (
        <ul
          {...listHandlers}
          className="max-lg:relative max-lg:mt-[32px] max-lg:h-[650px] max-lg:w-full max-lg:touch-pan-y lg:mt-[47px] lg:mr-[98px] lg:ml-[99px] lg:grid lg:w-auto lg:grid-cols-4 lg:gap-x-[59.5px] lg:self-stretch"
        >
          {shownCards.map((card, index) => (
            <CategoryCard
              key={card.tipo}
              card={card}
              type={typeBySlug.get(card.tipo)}
              offset={slots[index].offset}
              previousOffset={slotsBefore[index].offset}
            />
          ))}
        </ul>
      )}
      <Button as={Link} to="/catalogo" className="mt-[31px] h-[72px] w-[340px] lg:relative lg:mt-[47px] lg:self-start lg:wf-cx-739">
        {/* El SVG móvil escribe «Ver catálogo»; el nombre accesible sigue siendo el del botón de escritorio. */}
        <span className="max-lg:font-sans max-lg:text-[40px] max-lg:font-semibold max-lg:lowercase max-lg:first-letter:uppercase lg:text-[45px]">Ver Catálogo</span>
      </Button>
      {types.status === 'success' && (
        <ProgressSteps types={shownCards.map((card) => typeBySlug.get(card.tipo))} active={active} onSelect={moveTo} />
      )}
    </section>
  );
}
