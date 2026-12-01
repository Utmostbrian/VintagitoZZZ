import { useId, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

// Presentación de cada red en los wireframes Home: un marco negro con la captura del perfil sobre un panel blanco.
// Bajo lg, las cajas del SVG «01 · Home — MÓVIL»: dos marcos en fila, TikTok 78 px más abajo y asomando por la derecha,
// y solo el gato de Instagram; la captura de Instagram arranca 1,142 px antes que el relleno del marco, como en el SVG.
// Desde lg, las del SVG «01 · Home _ Cambio de estado»: dos tarjetas de 570 × 903 con radio 25, la captura de 525 × 765
// a 108 px del borde superior y un gato apoyado sobre cada tarjeta. Las tarjetas crecen con la ventana y todo lo de adentro
// se mide en --px (un px del SVG en el ancho real de la tarjeta), así la tarjeta entera es el wireframe a escala.
const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    mascot: {
      src: '/assets/mascot/pose5.webp',
      size: 149,
      place: 'max-lg:-top-[127.2px] max-lg:-left-[1.1px] max-lg:w-[166.2px] lg:-top-[calc(114*var(--px))] lg:-left-[calc(1*var(--px))] lg:w-[calc(149*var(--px))]',
    },
    box: 'max-lg:h-[1007.4px] max-lg:w-[636px]',
    capture: 'max-lg:-ml-[1.142px] max-lg:w-[585.683px]',
    theme: 'max-lg:rounded-[16px] max-lg:pt-[32px] max-lg:pr-[26.7px] max-lg:pb-[33.5px] max-lg:pl-[25.7px] lg:pl-[calc(22*var(--px))]',
    header: 'max-lg:-ml-[3.7px] max-lg:h-[88.5px] max-lg:gap-[20.6px] lg:gap-[calc(10*var(--px))] lg:pt-[calc(32*var(--px))]',
    icon: 'max-lg:size-[40px] lg:size-[calc(40*var(--px))]',
    arrow: 'max-lg:mt-[1.6px] max-lg:mr-[60.6px]',
  },
  tiktok: {
    label: 'TikTok',
    mascot: { src: '/assets/mascot/pose13.webp', size: 125, place: 'max-lg:hidden lg:-top-[calc(112*var(--px))] lg:right-0 lg:w-[calc(125*var(--px))]' },
    box: 'max-lg:mt-[78px] max-lg:h-[806px] max-lg:w-[509px]',
    capture: '',
    theme: 'rounded-(--radius-card) max-lg:px-[20.5px] max-lg:pt-[31px] max-lg:pb-[26.8px] lg:pl-[calc(23*var(--px))]',
    header: 'max-lg:h-[65.4px] max-lg:gap-[8.4px] max-lg:pl-[4.5px] lg:gap-[calc(17*var(--px))] lg:pt-[calc(31*var(--px))] lg:pl-[calc(2*var(--px))]',
    icon: 'max-lg:h-[37px] max-lg:w-[32px] lg:h-[calc(37*var(--px))] lg:w-[calc(32*var(--px))]',
    arrow: '',
  },
};

const EXTERNAL_LINK = { target: '_blank', rel: 'noopener noreferrer' };

/** Captura del perfil (site.perfiles[].captura), que lleva a la red social; sin captura o si no descarga, un aviso. */
function ProfileCapture({ profile, label }) {
  const [failed, setFailed] = useState(false);
  if (!profile.captura || failed) {
    return (
      <p className="flex size-full items-center justify-center p-6 text-center max-lg:text-[30px]">
        Aún no cargamos la captura de {label}.
      </p>
    );
  }
  const { cloudinary_public_id: source, texto_alternativo: alt } = profile.captura;
  return (
    <a href={profile.url} {...EXTERNAL_LINK} className="block size-full focus-visible:outline-offset-[-3px]">
      <ResponsiveImage
        source={source}
        alt={alt}
        width={600}
        height={870}
        sizes="(min-width: 1024px) 37vw, 66vw"
        className="size-full object-cover object-top"
        onError={() => setFailed(true)}
      />
    </a>
  );
}

function SocialCard({ profile }) {
  const card = PLATFORM_CARDS[profile.plataforma];

  return (
    <li className={`relative max-lg:shrink-0 max-lg:snap-start lg:aspect-[570/903] lg:@container lg:[--px:calc(100cqw/570)] ${card.box}`}>
      <img
        src={card.mascot.src}
        alt=""
        width={card.mascot.size}
        height={card.mascot.size}
        loading="lazy"
        className={`absolute top-0 z-10 aspect-square ${card.mascot.place}`}
      />
      <article className={`relative flex h-full flex-col bg-ink text-left text-paper lg:rounded-[calc(25*var(--px))] lg:pr-[calc(23*var(--px))] lg:pb-[calc(30*var(--px))] ${card.theme}`}>
        <header className={`flex items-start lg:h-[calc(108*var(--px))] ${card.header}`}>
          <Icon name={profile.plataforma} className={`size-8 ${card.icon}`} />
          <h3 className="flex-1 font-heading leading-none max-lg:text-[50px] lg:text-[length:calc(50*var(--px))] lg:leading-[calc(40*var(--px))]">{card.label}</h3>
          <a
            href={profile.url}
            {...EXTERNAL_LINK}
            aria-label={`Abrir ${card.label} de @${profile.usuario}`}
            className={`tap-area flex size-11 items-center justify-center lg:size-[calc(44*var(--px))] ${card.arrow}`}
          >
            <Icon name="arrow-up-right" className="max-lg:size-11 lg:size-[calc(40*var(--px))]" />
          </a>
        </header>
        <div className={`flex-1 overflow-hidden bg-paper text-social-ink ${card.capture}`}>
          <ProfileCapture profile={profile} label={card.label} />
        </div>
      </article>
    </li>
  );
}

/** «¡Nuestras Redes!»: perfiles de site.perfiles (RF-13), cada uno con la captura de su red. */
export function SocialSection({ profiles }) {
  const titleId = useId();
  const shownProfiles = profiles.filter((profile) => PLATFORM_CARDS[profile.plataforma]);

  return (
    <section id="redes" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center text-center max-lg:pt-[218px] lg:pt-[65px] lg:pb-[81px]">
      <h2 id={titleId} className="flex flex-col items-center font-heading leading-none max-lg:-translate-x-[2.5px] lg:relative lg:self-start lg:wf-cx-745.75">
        {/* Desde lg cada línea conserva el interlineado de text-2xl y text-4xl con que se alineó al SVG Home. */}
        <span className="text-[50px] lg:leading-(--text-2xl--line-height)">Ven y siguenos en</span>
        <span className="text-[70px] max-lg:-mt-[3px] lg:-mt-[14px] lg:leading-(--text-4xl--line-height)">¡Nuestras Redes!</span>
      </h2>
      <ul className="max-lg:mt-[6.6px] max-lg:flex max-lg:w-full max-lg:snap-x max-lg:items-start max-lg:gap-[18px] max-lg:overflow-x-auto max-lg:scroll-px-[82.1px] max-lg:px-[82.1px] max-lg:pt-[127.2px] lg:mt-[56px] lg:grid lg:mr-[111px] lg:ml-[123px] lg:w-auto lg:max-w-none lg:self-stretch lg:grid-cols-2 lg:gap-x-[66px]">
        {shownProfiles.map((profile) => (
          <SocialCard key={profile.plataforma} profile={profile} />
        ))}
      </ul>
    </section>
  );
}
