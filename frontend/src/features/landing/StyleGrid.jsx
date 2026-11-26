import { useId } from 'react';
import { Link } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

// Desde lg la tarjeta más ancha (la columna central) ocupa unos dos quintos de la ventana.
const CARD_IMAGE_SIZES = '(min-width: 1024px) 40vw, 50vw';

// Cajas del SVG Home desde lg: dos tarjetas altas a los costados y dos apiladas al centro, cada rótulo en su
// lugar del wireframe. Las del centro guardan la proporción 569×333 al crecer y fijan el alto de las filas; las filas
// de 5 y 22 px reproducen el desfase vertical entre ellas y las altas, que se estiran a lo que sumen.
const CARD_LAYOUTS = [
  { card: 'lg:col-start-1 lg:row-span-4 lg:row-start-1', label: 'lg:left-[8.25px] lg:bottom-[43px]' },
  { card: 'lg:col-start-2 lg:row-start-2 lg:aspect-569/333', label: 'lg:left-[38.25px] lg:bottom-[60px]' },
  { card: 'lg:col-start-2 lg:row-span-2 lg:row-start-4 lg:aspect-569/333', label: 'lg:left-[19.25px] lg:bottom-[53px]' },
  { card: 'lg:col-start-3 lg:row-span-4 lg:row-start-1', label: 'lg:left-[31.25px] lg:bottom-[43px]' },
];

function SleepingCat() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative aspect-516/420 w-56 md:w-[400px] lg:-mt-[21px] lg:w-[516px] lg:self-start lg:wf-cx-715"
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
    <section id="colecciones" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center px-4 py-16 lg:px-0 lg:pt-0 lg:pb-0">
      <SleepingCat />
      <h2 id={titleId} className="font-heading text-4xl leading-none md:text-[70px] lg:relative lg:mt-[3px] lg:self-start lg:wf-cx-739">
        Nuestras Colecciones
      </h2>
      <ul className="mt-10 grid w-full max-w-page grid-cols-2 gap-4 md:gap-6 lg:mt-[44px] lg:mr-[39.4px] lg:ml-[29.6px] lg:w-auto lg:max-w-none lg:self-stretch lg:grid-cols-[367fr_569fr_367fr] lg:grid-rows-[5px_auto_22px_auto_5px] lg:gap-x-[34px] lg:gap-y-0">
        {shownCards.map((card, index) => {
          const style = styleBySlug.get(card.estilo);
          const layout = CARD_LAYOUTS[index % CARD_LAYOUTS.length];
          return (
            <li key={card.estilo} className={layout.card}>
              <Link
                to={`/colecciones/${style.slug}`}
                className="group relative block aspect-4/5 size-full overflow-hidden border-4 border-ink lg:aspect-auto"
              >
                <ResponsiveImage
                  source={card.cloudinary_public_id}
                  alt=""
                  width={569}
                  height={688}
                  sizes={CARD_IMAGE_SIZES}
                  className="size-full object-cover transition-transform group-hover:scale-105"
                />
                <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent to-scrim transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 group-focus-visible:opacity-100" />
                <span className={`absolute bottom-4 left-4 font-heading text-2xl leading-none text-paper md:text-[35px] ${layout.label}`}>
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
