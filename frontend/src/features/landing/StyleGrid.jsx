import { useId } from 'react';
import { Link } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { HOVER_SCRIM_CLASS } from '@/components/ui/hoverReveal';

// Bajo lg cada paralelogramo mide 407 de los 892 px del lienzo; desde lg la tarjeta más ancha (la columna central)
// ocupa unos dos quintos de la ventana.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 40vw, 46vw';

// Bajo lg, la cascada de paralelogramos del SVG «01 · Home — MÓVIL», cada uno sobre el anterior y sin rótulo visible.
// Se apilan en la única celda de la lista con márgenes en lugar de posición absoluta: así la lista mide hasta la base
// de la última tarjeta y no deja hueco cuando hay menos de cuatro.
// Desde lg, las cajas del SVG Home: dos tarjetas altas a los costados y dos apiladas al centro, cada rótulo en su
// lugar del wireframe. Las del centro guardan la proporción 569×333 al crecer y fijan el alto de las filas; las filas
// de 5 y 22 px reproducen el desfase vertical entre ellas y las altas, que se estiran a lo que sumen.
const CARD_LAYOUTS = [
  { card: 'max-lg:ml-[573.2px] lg:col-start-1 lg:row-span-4 lg:row-start-1', label: 'lg:left-[8.25px] lg:bottom-[43px]' },
  { card: 'max-lg:mt-[73.6px] max-lg:ml-[299.8px] lg:col-start-2 lg:row-start-2 lg:aspect-569/333', label: 'lg:left-[38.25px] lg:bottom-[60px]' },
  {
    card: 'max-lg:mt-[208px] max-lg:ml-[19.2px] lg:col-start-2 lg:row-span-2 lg:row-start-4 lg:aspect-569/333',
    label: 'lg:left-[19.25px] lg:bottom-[53px]',
  },
  { card: 'max-lg:mt-[284.2px] max-lg:-ml-[247px] lg:col-start-3 lg:row-span-4 lg:row-start-1', label: 'lg:left-[31.25px] lg:bottom-[43px]' },
];

// Bajo lg el clip-path del paralelogramo recorta el outline del enlace (WCAG 2.4.7): con foco de teclado el li dibuja un
// trazo blanco y uno negro de 3 px reales (--design-scale es la escala del lienzo) con drop-shadow, que sigue la forma
// recortada sin cambiar ninguna caja, y sube sobre la tarjeta que lo tapa en la cascada. Literal para que Tailwind lo genere.
const FOCUS_STROKE_CLASS =
  'max-lg:has-focus-visible:z-10 max-lg:has-focus-visible:[--stroke:calc(3px/var(--design-scale))] max-lg:has-focus-visible:[filter:drop-shadow(var(--stroke)_0_0_var(--color-paper))_drop-shadow(calc(-1*var(--stroke))_0_0_var(--color-paper))_drop-shadow(0_var(--stroke)_0_var(--color-paper))_drop-shadow(0_calc(-1*var(--stroke))_0_var(--color-paper))_drop-shadow(var(--stroke)_0_0_var(--color-ink))_drop-shadow(calc(-1*var(--stroke))_0_0_var(--color-ink))_drop-shadow(0_var(--stroke)_0_var(--color-ink))_drop-shadow(0_calc(-1*var(--stroke))_0_var(--color-ink))]';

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

/** «Nuestras Colecciones»: estilos de site.colecciones_portada, cada uno a su página de colección (RF-12). */
export function StyleGrid({ cards, styles }) {
  const titleId = useId();
  const styleBySlug = new Map(styles.map((style) => [style.slug, style]));
  const shownCards = cards.filter((card) => styleBySlug.has(card.estilo));

  return (
    <section id="colecciones" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center max-lg:pt-[33px]">
      <SleepingCat />
      <h2 id={titleId} className="self-start font-heading text-[70px] leading-none max-lg:mt-[6px] max-lg:ml-[121px] lg:relative lg:mt-[3px] lg:wf-cx-739">
        Nuestras Colecciones
      </h2>
      <ul className="grid max-lg:mt-[50px] max-lg:w-full max-lg:grid-cols-1 max-lg:empty:hidden lg:mt-[44px] lg:mr-[39.4px] lg:ml-[29.6px] lg:w-auto lg:self-stretch lg:grid-cols-[367fr_569fr_367fr] lg:grid-rows-[5px_auto_22px_auto_5px] lg:gap-x-[34px] lg:gap-y-0">
        {shownCards.map((card, index) => {
          const style = styleBySlug.get(card.estilo);
          const layout = CARD_LAYOUTS[index % CARD_LAYOUTS.length];
          return (
            <li key={card.estilo} className={`max-lg:col-start-1 max-lg:row-start-1 max-lg:h-[594.4px] max-lg:w-[406.8px] ${FOCUS_STROKE_CLASS} ${layout.card}`}>
              <Link
                to={`/colecciones/${style.slug}`}
                className="group relative block size-full overflow-hidden border-ink max-lg:[clip-path:var(--clip-collection-card)] lg:border-4"
              >
                <ResponsiveImage
                  source={card.cloudinary_public_id}
                  alt=""
                  width={569}
                  height={688}
                  sizes={CARD_IMAGE_SIZES}
                  className="size-full object-cover transition-transform group-hover:scale-105"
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
