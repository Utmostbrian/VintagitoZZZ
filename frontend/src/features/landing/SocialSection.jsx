import { useId, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

// Presentación de cada red en los wireframes Home. Bajo lg, las cajas del SVG «01 · Home — MÓVIL»: dos marcos negros en
// fila, TikTok 78 px más abajo y asomando por la derecha, con la captura del perfil sobre un panel blanco y solo el gato
// de Instagram. La captura de Instagram arranca 1,142 px antes que el relleno del marco, como en el SVG. Desde lg, las
// dos tarjetas reparten el ancho en la proporción del SVG Home (644 y 652 px) y crecen con la ventana; la captura ocupa
// la caja de las publicaciones de ese SVG (604 × 292 y 600 × 292) mostrando la cabecera del perfil, y el gato se ubica
// respecto de la esquina de la tarjeta. Instagram baja 4 px para terminar a la misma altura que TikTok.
const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    mascot: {
      src: '/assets/mascot/pose5.webp',
      size: 149,
      place: 'max-lg:-top-[127.2px] max-lg:-left-[1.1px] max-lg:w-[166.2px] lg:-top-[110px] lg:left-[3px] lg:w-[149px]',
    },
    box: 'max-lg:h-[1007.4px] max-lg:w-[636px] lg:mt-[4px]',
    capture: 'max-lg:-ml-[1.142px] max-lg:w-[585.683px] lg:aspect-[604/292]',
    theme:
      'max-lg:rounded-[16px] max-lg:bg-ink max-lg:pt-[32px] max-lg:pr-[26.7px] max-lg:pb-[33.5px] max-lg:pl-[25.7px] max-lg:text-paper lg:rounded-[14px] lg:border-4 lg:border-ink lg:bg-paper lg:px-[16px] lg:pt-[15px] lg:text-social-ink',
    header: 'max-lg:-ml-[3.7px] max-lg:h-[88.5px] max-lg:gap-[20.6px] lg:h-[73px] lg:pl-[8px]',
    icon: 'max-lg:size-[40px] lg:size-[44px]',
    arrow: 'max-lg:mt-[1.6px] max-lg:mr-[60.6px]',
    lema: 'lg:mt-[2.25px]',
    caption: 'text-social-caption',
    divider: 'border-social-divider',
    footer: 'lg:h-[59px] lg:pl-[4px] lg:pr-[50px]',
  },
  tiktok: {
    label: 'TikTok',
    mascot: { src: '/assets/mascot/pose13.webp', size: 125, place: 'max-lg:hidden lg:-top-[104px] lg:right-[31px] lg:w-[125px]' },
    box: 'max-lg:mt-[78px] max-lg:h-[806px] max-lg:w-[509px]',
    capture: 'lg:aspect-[600/292]',
    theme:
      'rounded-(--radius-card) bg-ink text-paper max-lg:px-[20.5px] max-lg:pt-[31px] max-lg:pb-[26.8px] lg:pt-[21px] lg:pr-[31px] lg:pl-[21px]',
    header: 'max-lg:h-[65.4px] max-lg:gap-[8.4px] max-lg:pl-[4.5px] lg:h-[75px] lg:pl-[6px]',
    icon: 'max-lg:h-[37px] max-lg:w-[32px] lg:h-[44px] lg:w-[44px]',
    arrow: '',
    lema: 'lg:mt-[3.25px]',
    caption: 'text-social-caption-dark',
    footer: 'lg:mt-auto lg:h-[63px] lg:pr-[49px]',
  },
};

const EXTERNAL_LINK = { target: '_blank', rel: 'noopener noreferrer' };

/** Captura del perfil (site.perfiles[].captura), que lleva a la red social; sin captura o si no descarga, un aviso. */
function ProfileCapture({ profile, label }) {
  const [failed, setFailed] = useState(false);
  if (!profile.captura || failed) {
    return (
      <p className="flex size-full items-center justify-center p-6 text-center max-lg:text-[30px] lg:text-[14.4px]">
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
        sizes="(min-width: 1024px) 45vw, 66vw"
        className="size-full object-cover object-top"
        onError={() => setFailed(true)}
      />
    </a>
  );
}

function SocialCard({ profile }) {
  const card = PLATFORM_CARDS[profile.plataforma];

  return (
    <li className={`relative max-lg:shrink-0 max-lg:snap-start ${card.box}`}>
      <img
        src={card.mascot.src}
        alt=""
        width={card.mascot.size}
        height={card.mascot.size}
        loading="lazy"
        className={`absolute top-0 z-10 aspect-square ${card.mascot.place}`}
      />
      <article className={`relative flex h-full flex-col text-left lg:pb-0 ${card.theme}`}>
        <header className={`flex items-start lg:gap-[17px] ${card.header}`}>
          <Icon name={profile.plataforma} className={`size-8 lg:mt-[8.25px] ${card.icon}`} />
          <div className="flex-1">
            <h3 className="font-heading leading-none max-lg:text-[50px] lg:mt-[1.5px] lg:text-[31.25px] lg:tracking-[0.05em]">{card.label}</h3>
            <p className={`uppercase max-lg:hidden lg:text-[10.5px] lg:font-medium lg:tracking-normal ${card.lema} ${card.caption}`}>{profile.lema}</p>
          </div>
          <a
            href={profile.url}
            {...EXTERNAL_LINK}
            aria-label={`Abrir ${card.label} de @${profile.usuario}`}
            className={`tap-area flex size-11 items-center justify-center lg:mt-px lg:-mr-[4.5px] ${card.arrow}`}
          >
            <Icon name="arrow-up-right" className="max-lg:size-11 lg:size-[25.5px]" />
          </a>
        </header>
        <div className={`overflow-hidden bg-paper text-social-ink max-lg:flex-1 ${card.capture}`}>
          <ProfileCapture profile={profile} label={card.label} />
        </div>
        {card.divider && <hr className={`max-lg:hidden lg:mt-auto ${card.divider}`} />}
        <a
          href={profile.url}
          {...EXTERNAL_LINK}
          className={`flex min-h-11 items-center justify-between gap-3 max-lg:hidden lg:items-baseline lg:pt-[14px] ${card.footer}`}
        >
          <span className="font-bold lg:text-[16.25px]">@{profile.usuario}</span>
          <span className="lg:text-[14.4px] lg:font-medium">Ver {card.label}</span>
        </a>
      </article>
    </li>
  );
}

/** «¡Nuestras Redes!»: perfiles de site.perfiles, cada uno con la captura de su red (RF-13). */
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
      <ul className="max-lg:mt-[6.6px] max-lg:flex max-lg:w-full max-lg:snap-x max-lg:items-start max-lg:gap-[18px] max-lg:overflow-x-auto max-lg:scroll-px-[82.1px] max-lg:px-[82.1px] max-lg:pt-[127.2px] lg:mt-[44px] lg:grid lg:mr-[39px] lg:ml-[64px] lg:w-auto lg:max-w-none lg:self-stretch lg:grid-cols-[644fr_652fr] lg:gap-x-[41px]">
        {shownProfiles.map((profile) => (
          <SocialCard key={profile.plataforma} profile={profile} />
        ))}
      </ul>
    </section>
  );
}
