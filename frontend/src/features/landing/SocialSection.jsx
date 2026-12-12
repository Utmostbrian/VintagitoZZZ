import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

// Corrección del 12/12/2026 (captura «Nuestras Redes», 608 px de ancho): dos tarjetas negras de 246 × 339 con la última
// publicación de 211 × 263 a 40 px del borde superior y un gato apoyado sobre cada una. --u es un px de esa captura:
// desde lg la sección mide 608 de ellos; en cada tarjeta, 246. Bajo lg las tarjetas miden 636 px del lienzo de 892.
const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    mascot: {
      src: '/assets/mascot/pose5.webp',
      size: 149,
      place: '-top-[calc(55.8*var(--u))] -left-[calc(1*var(--u))] w-[calc(69.1*var(--u))]',
    },
    entranceDelay: '',
  },
  tiktok: {
    label: 'Tik Tok',
    mascot: {
      src: '/assets/mascot/pose13.webp',
      size: 125,
      place: '-top-[calc(53.9*var(--u))] -right-[calc(2*var(--u))] w-[calc(57.9*var(--u))]',
    },
    entranceDelay: 'delay-100',
  },
};

const EXTERNAL_LINK = { target: '_blank', rel: 'noopener noreferrer' };

/** true desde que la sección entra en la vista; sin IntersectionObserver se muestra de una vez. */
function useShownOnce() {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (shown) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setShown(true);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown]);

  return [ref, shown];
}

/** Última publicación de la red (site.perfiles[].captura), que lleva al perfil; sin imagen o si no descarga, un aviso. */
function LatestPost({ profile, label }) {
  const [failed, setFailed] = useState(false);
  if (!profile.captura || failed) {
    return (
      <p className="flex size-full items-center justify-center bg-paper p-6 text-center text-social-ink max-lg:text-[30px]">
        Aún no cargamos la última publicación de {label}.
      </p>
    );
  }
  const { cloudinary_public_id: source, texto_alternativo: alt } = profile.captura;
  return (
    <a href={profile.url} {...EXTERNAL_LINK} className="block size-full focus-visible:outline-offset-[-3px]">
      <ResponsiveImage
        source={source}
        alt={alt}
        width={211}
        height={263}
        sizes="(min-width: 1024px) 35vw, 61vw"
        className="size-full object-cover"
        onError={() => setFailed(true)}
      />
    </a>
  );
}

function SocialCard({ profile, shown }) {
  const card = PLATFORM_CARDS[profile.plataforma];
  const entrance = shown ? card.entranceDelay : 'translate-y-2 opacity-0';

  return (
    <li
      className={`relative aspect-[246/339] transition-[opacity,translate] @container [--u:calc(100cqw/246)] max-lg:w-[636px] max-lg:shrink-0 max-lg:snap-start ${entrance}`}
    >
      <img
        src={card.mascot.src}
        alt=""
        width={card.mascot.size}
        height={card.mascot.size}
        loading="lazy"
        className={`absolute z-10 aspect-square ${card.mascot.place}`}
      />
      <article className="flex h-full flex-col rounded-[calc(5*var(--u))] bg-ink pr-[calc(17*var(--u))] pl-[calc(18*var(--u))] text-left text-paper">
        <header className="flex h-[calc(40*var(--u))] items-center gap-[calc(6*var(--u))] pt-[calc(1.5*var(--u))]">
          <Icon name={profile.plataforma} className="size-[calc(16*var(--u))]" />
          <h3 className="flex-1 font-heading text-[length:calc(21*var(--u))] leading-none">{card.label}</h3>
          <a
            href={profile.url}
            {...EXTERNAL_LINK}
            aria-label={`Abrir ${card.label} de @${profile.usuario}`}
            className="tap-area -mr-[calc(2*var(--u))] flex size-[calc(22*var(--u))] items-center justify-center"
          >
            <Icon name="arrow-up-right" className="size-full" />
          </a>
        </header>
        <div className="aspect-[211/263] overflow-hidden">
          <LatestPost profile={profile} label={card.label} />
        </div>
        <p className="flex flex-1 items-center font-sans text-[length:calc(10*var(--u))] text-paper/85 max-lg:text-[30px]">
          Ve más en nuestro perfil
        </p>
      </article>
    </li>
  );
}

/** «Nuestras Redes»: perfiles de site.perfiles (RF-13), cada uno con la última publicación de su red. */
export function SocialSection({ profiles }) {
  const titleId = useId();
  const [listRef, shown] = useShownOnce();
  const shownProfiles = profiles.filter((profile) => PLATFORM_CARDS[profile.plataforma]);

  return (
    <section
      id="redes"
      aria-labelledby={titleId}
      className="flex scroll-mt-24 flex-col items-center text-center max-lg:pt-[218px] lg:pt-[65px] lg:pb-[81px] lg:@container"
    >
      <h2
        id={titleId}
        className="flex flex-col items-center font-heading leading-none max-lg:-translate-x-[2.5px] lg:relative lg:self-start lg:wf-cx-733 lg:[--u:calc(100cqw/608)]"
      >
        <span className="text-[50px] lg:text-[length:calc(23*var(--u))]">Mira lo último en</span>{' '}
        <span className="text-[70px] lg:text-[length:calc(32*var(--u))]">Nuestras Redes</span>
      </h2>
      <ul
        ref={listRef}
        className="max-lg:mt-[6.6px] max-lg:flex max-lg:w-full max-lg:snap-x max-lg:items-start max-lg:gap-[18px] max-lg:overflow-x-auto max-lg:scroll-px-[82.1px] max-lg:px-[82.1px] max-lg:pt-[145px] lg:mt-[calc(100cqw*27.5/608)] lg:grid lg:w-[calc(546/608*100%)] lg:grid-cols-2 lg:gap-x-[calc(54/546*100%)]"
      >
        {shownProfiles.map((profile) => (
          <SocialCard key={profile.plataforma} profile={profile} shown={shown} />
        ))}
      </ul>
    </section>
  );
}
