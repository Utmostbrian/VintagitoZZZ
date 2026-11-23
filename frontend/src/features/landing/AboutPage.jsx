import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { SectionError } from '@/components/ui/SectionError';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';

const COLLAGE_IMAGE_SIZES = '(min-width: 1024px) 375px, 38vw';

/** Tres fotos superpuestas (wireframe Acerca de Nosotros): la central encima; en secciones pares, más alta. */
function Collage({ images, raised }) {
  return (
    <div className="mx-auto flex max-w-[979px] items-start justify-center">
      {images.map((image, index) => {
        const isCenter = index === 1;
        return (
          <ResponsiveImage
            key={image.cloudinary_public_id}
            source={image.cloudinary_public_id}
            alt={image.texto_alternativo}
            width={375}
            height={isCenter ? 466 : 502}
            sizes={COLLAGE_IMAGE_SIZES}
            className={`w-[38.3%] object-cover ${
              isCenter
                ? `relative z-10 -mx-[7.5%] aspect-[375/466] ${raised ? '-translate-y-8 md:-translate-y-16' : ''}`
                : 'aspect-[374/502]'
            }`}
          />
        );
      })}
    </div>
  );
}

function CallToCatalog({ title, text }) {
  return (
    <div className="relative mx-auto mt-52 max-w-[905px] md:mt-[350px]">
      {/* Va antes que la tarjeta para quedar detrás: la tarjeta le tapa las patas, como en el wireframe. */}
      <img
        src="/assets/mascot/gato-asomandose.webp"
        alt=""
        width="288"
        height="288"
        loading="lazy"
        className="absolute bottom-full left-1/2 h-auto w-48 -translate-x-[52%] translate-y-[18%] md:w-72"
      />
      <div className="relative rounded-(--radius-panel) bg-ink px-6 py-12 text-paper md:px-14 md:py-16">
        <h2 className="font-display text-3xl md:text-[2.5rem]">{title}</h2>
        <p className="mt-4 max-w-2xl font-heading text-lg md:text-[1.4rem]">{text}</p>
        <Button as={Link} to="/catalogo" variant="inverse" className="mt-8 md:min-h-[58px] md:min-w-[277px] md:text-2xl">
          Ver Catálogo
        </Button>
      </div>
    </div>
  );
}

function AboutContent({ about }) {
  return (
    <>
      <header className="flex flex-col items-center gap-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-[745px]">
          {/* Sangría francesa: la segunda línea del título entra a la derecha como en el wireframe. */}
          <h1 className="max-w-[9ch] font-display text-5xl leading-none md:box-content md:max-w-[6.5em] md:indent-[-2.5em] md:pl-[2.5em] md:text-[5.6rem]">
            {about.titulo}
          </h1>
          <p className="mt-6 text-lg md:text-2xl">{about.texto}</p>
        </div>
        <img
          src="/assets/mascot/logo-logosinfondo.webp"
          alt=""
          width="491"
          height="491"
          className="h-auto w-48 md:w-[491px]"
        />
      </header>
      {about.secciones.map((section, index) => (
        <section key={section.titulo} className="mt-24 text-center md:mt-32">
          <Collage images={section.imagenes} raised={index % 2 === 1} />
          <h2 className="mt-12 font-heading text-3xl md:text-5xl">{section.titulo}</h2>
          <p className="mx-auto mt-4 max-w-[1050px] text-lg md:text-2xl">{section.texto}</p>
        </section>
      ))}
      <CallToCatalog title={about.llamado.titulo} text={about.llamado.texto} />
    </>
  );
}

/** «¿Quiénes Somos?» (P-01, wireframe Acerca de Nosotros) con los textos de bloques.nosotros (RF-12). */
export default function AboutPage() {
  const { status, data, reload } = useSite();
  return (
    <div className="mx-auto max-w-page overflow-x-clip px-4 pt-12 pb-24 md:pt-20">
      {status === 'loading' && <Skeleton className="h-[480px] rounded-(--radius-card)" />}
      {status === 'error' && <SectionError message="No pudimos cargar esta página." onRetry={reload} />}
      {status === 'success' && <AboutContent about={data.site.bloques.nosotros} />}
    </div>
  );
}
