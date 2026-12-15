import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { BELOW_LG_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { prefersReducedMotion } from '@/lib/motion';
import { listFeaturedProducts } from '@/services/productService';
import { ProductCard } from '@/features/catalog/ProductCard';
import { FADE_IN } from '@/features/landing/cardMotion';
import { carouselSlots, wrapIndex } from '@/features/landing/carouselSlots';
import { FEATURED_EASING, FEATURED_TRANSITION_MS } from '@/features/landing/FeaturedGrid';
import { ProgressSteps } from '@/features/landing/ProgressSteps';
import { useSwipe } from '@/features/landing/useSwipe';
import { focusNeighbourButton } from './focusNeighbourButton';

// Una fila del wireframe CARRITO.
const RECOMMENDED_COUNT = 4;
// Bajo lg se ven dos tarjetas a la vez, del mismo tamaño: las dos columnas que dejaban media fila en blanco.
const VISIBLE_CARDS = 2;

const CARD_TIMING = { duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING };
const SLIDE_TIMING = { transitionDuration: `${FEATURED_TRANSITION_MS}ms`, transitionTimingFunction: FEATURED_EASING };

// Cuatro columnas fluidas con los márgenes (90 y 76 px) y el hueco (79 px) del wireframe: las tarjetas crecen con la ventana.
const GRID_CLASS = 'grid grid-cols-2 gap-4 lg:mt-[37.74px] lg:mr-[76px] lg:ml-[90px] lg:grid-cols-4 lg:gap-x-[79px]';
// Todas las tarjetas comparten la única celda y cada una se corre --slot anchos de tarjeta más el hueco: la 0 y la 1 se
// ven y el resto espera recortado a los lados. El margen del recorte deja ver el foco de las tarjetas de los bordes.
const CAROUSEL_CLASS =
  'grid touch-pan-y grid-cols-[calc((100%-var(--card-gap))/2)] overflow-x-clip [--card-gap:1rem] [overflow-clip-margin:4px]';
const CAROUSEL_CARD_CLASS = '[grid-area:1/1] translate-x-[calc(var(--slot)*(100%+var(--card-gap)))] transition-[translate]';

const isInView = (slot) => slot >= 0 && slot < VISIBLE_CARDS;

// Quieto hasta que el pulgar lo desliza (pedido del 03/12/2026): no rota solo.
function useLoopCarousel(count, enabled) {
  const [active, setActive] = useState(0);
  const [reducedMotion] = useState(prefersReducedMotion);
  const moveBy = (step) => setActive((current) => wrapIndex(current + step, count));
  const swipeHandlers = useSwipe(moveBy);
  const activeIndex = count ? active % count : 0;
  return {
    active: activeIndex,
    slots: carouselSlots(count, activeIndex),
    moveTo: setActive,
    listHandlers: enabled ? swipeHandlers : {},
    reducedMotion,
  };
}

// La tarjeta que salta más de un lugar (la vuelta del loop) cambia de sitio sin deslizarse, para no cruzar la pantalla,
// y si cae a la vista entra con un fundido. Se compara por prenda: agregar una al carrito corre los índices de las demás.
function useJumpWithoutSliding(slotById, reducedMotion) {
  const cards = useRef(new Map());
  const previous = useRef(new Map());

  useLayoutEffect(() => {
    for (const [id, slot] of slotById) {
      const card = cards.current.get(id);
      const before = previous.current.get(id);
      if (!card || before === undefined || Math.abs(slot - before) <= 1) continue;
      card.style.transition = 'none';
      card.getBoundingClientRect();
      card.style.transition = '';
      if (isInView(slot) && !reducedMotion) card.animate?.(FADE_IN, CARD_TIMING);
    }
    previous.current = slotById;
  });

  return (id) => (card) => {
    if (card) cards.current.set(id, card);
    else cards.current.delete(id);
  };
}

/** La tarjeta agregada sale de la lista, así que el foco pasa a la vecina (o a `onFocusLost`). */
export function RecommendedProducts({ excludedIds, onFocusLost, announce }) {
  const headingId = useId();
  const { status, data } = useAsync(listFeaturedProducts, []);
  const products = (data ?? [])
    .filter((product) => product.estado_stock === 'disponible' && !excludedIds.includes(product._id))
    .slice(0, RECOMMENDED_COUNT);
  const belowLg = useMediaQuery(BELOW_LG_QUERY);
  const isCarousel = belowLg && products.length > VISIBLE_CARDS;
  const { active, slots, moveTo, listHandlers, reducedMotion } = useLoopCarousel(products.length, isCarousel);
  const slotById = new Map(isCarousel ? slots.map(({ index, offset }) => [products[index]._id, offset]) : []);
  const registerCard = useJumpWithoutSliding(slotById, reducedMotion);

  const handleAdd = (product, addButton) => {
    if (!focusNeighbourButton(addButton, 'li')) onFocusLost();
    announce(`Agregaste ${product.titulo} al carrito.`);
  };

  if (status !== 'success' || !products.length) return null;

  return (
    <section aria-labelledby={headingId} className="mt-16 lg:mt-[102.26px]">
      <h2 id={headingId} className="font-heading text-[1.75rem] leading-none lg:ml-[90px] lg:text-[2rem]">
        Prendas que te pueden interesar
      </h2>
      <ul aria-labelledby={headingId} {...listHandlers} className={`mt-6 ${isCarousel ? CAROUSEL_CLASS : GRID_CLASS}`}>
        {products.map((product, index) => {
          const slot = slotById.get(product._id);
          return (
            <li
              key={product._id}
              ref={registerCard(product._id)}
              style={isCarousel ? { '--slot': slot, ...SLIDE_TIMING } : undefined}
              className={isCarousel ? CAROUSEL_CARD_CLASS : undefined}
              onFocus={isCarousel && !isInView(slot) ? () => moveTo(index) : undefined}
            >
              <ProductCard
                product={product}
                listName="carrito"
                position={index + 1}
                onAdd={(addButton) => handleAdd(product, addButton)}
              />
            </li>
          );
        })}
      </ul>
      {/* Indicador bajo el carrusel del carrito móvil (pedido del 15/12/2026, captura «Así xd»). */}
      {isCarousel && (
        <ProgressSteps
          groupLabel="Elegir prenda"
          labels={products.map((product) => `Mostrar ${product.titulo}`)}
          active={active}
          onSelect={moveTo}
          className="mx-auto mt-6 h-[3px] w-[82px]"
        />
      )}
    </section>
  );
}
