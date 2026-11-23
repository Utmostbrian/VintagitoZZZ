import { useId } from 'react';
import { Link } from 'react-router';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 569px, 50vw';

// Cajas del SVG Home desde lg: dos tarjetas altas a los costados y dos apiladas al centro, cada rótulo en su
// lugar del wireframe. Las filas de 5 y 22 px reproducen el desfase vertical entre las tarjetas del centro y las altas.
const CARD_LAYOUTS = [
  { card: 'lg:col-start-1 lg:row-span-4 lg:row-start-1', label: 'lg:left-[7px] lg:bottom-[43px]' },
  { card: 'lg:col-start-2 lg:row-start-2', label: 'lg:left-[37px] lg:bottom-[60px]' },
  { card: 'lg:col-start-2 lg:row-span-2 lg:row-start-4', label: 'lg:left-[18px] lg:bottom-[53px]' },
  { card: 'lg:col-start-3 lg:row-span-4 lg:row-start-1', label: 'lg:left-[30px] lg:bottom-[43px]' },
];

function SleepingCat() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative aspect-516/420 w-56 md:w-[400px] lg:-mt-[22px] lg:w-[516px] lg:self-start lg:wf-ml-457"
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
    <section id="colecciones" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center px-4 py-16 lg:mx-auto lg:max-w-canvas lg:px-0 lg:pt-0 lg:pb-0">
      <SleepingCat />
      <h2 id={titleId} className="font-heading text-4xl leading-none md:text-[70px] lg:mt-[3px] lg:self-start lg:wf-ml-423">
        Nuestras Colecciones
      </h2>
      <ul className="mt-10 grid w-full max-w-page grid-cols-2 gap-4 md:gap-6 lg:mt-[44px] lg:max-w-none lg:self-start lg:wf-ml-30 lg:wf-w-1371 lg:grid-cols-[367fr_569fr_367fr] lg:grid-rows-[5px_333px_22px_328px_5px] lg:gap-x-[34px] lg:gap-y-0">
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
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent to-scrim" />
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
