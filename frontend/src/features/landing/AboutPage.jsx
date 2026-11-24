import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useSite } from '@/context/SiteContext';

const COLLAGE_IMAGE_SIZES = '(min-width: 1024px) 375px, 38vw';

// Cajas del SVG Acerca de Nosotros por sección: separación con el texto anterior, cuánto sube la foto central
// sobre las laterales y distancia de las fotos al título, distintas en cada sección del wireframe.
const SECTION_LAYOUTS = [
  { section: 'lg:mt-[196px]', raise: 'md:-translate-y-[37px]', title: 'lg:mt-[59px]' },
  { section: 'lg:mt-[255px]', raise: '-translate-y-8 md:-translate-y-16', title: 'lg:mt-[50px]' },
];

// Fotos del SVG sobre un ancho de 979: laterales de 374×502 y central de 375×503 que se monta 73 px sobre la
// izquierda y 71 px sobre la derecha.
const COLLAGE_PHOTO_CLASSES = {
  side: 'aspect-374/502 w-[38.2022%]',
  center: 'relative z-10 -mr-[7.2523%] -ml-[7.4566%] aspect-375/503 w-[38.3044%]',
};

/** Tres fotos superpuestas (wireframe Acerca de Nosotros): la central encima y más arriba que las laterales. */
function Collage({ images, raise }) {
  return (
    <div className="mx-auto flex max-w-[979px] items-start justify-center lg:relative lg:ml-0 lg:w-[979px] lg:wf-cx-718.5">
      {images.map((image, index) => {
        const isCenter = index === 1;
        return (
          <ResponsiveImage
            key={image.cloudinary_public_id}
            source={image.cloudinary_public_id}
            alt={image.texto_alternativo}
            width={375}
            height={502}
            sizes={COLLAGE_IMAGE_SIZES}
            className={`object-cover ${isCenter ? `${COLLAGE_PHOTO_CLASSES.center} ${raise}` : COLLAGE_PHOTO_CLASSES.side}`}
          />
        );
      })}
    </div>
  );
}

function CallToCatalog({ title, text }) {
  return (
    <div className="relative mx-auto mt-52 max-w-[905px] md:mt-[350px] lg:mt-[348.5px] lg:ml-0 lg:w-[905px] lg:wf-cx-714.5">
      {/* Va antes que la tarjeta para quedar detrás: la tarjeta le tapa las patas, como en el wireframe. */}
      <img
        src="/assets/mascot/gato-asomandose.webp"
        alt=""
        width="287"
        height="287"
        loading="lazy"
        className="absolute bottom-full left-1/2 h-auto w-48 -translate-x-[52%] translate-y-[18%] md:w-[287px]"
      />
      <div className="relative rounded-[6.34px] bg-ink px-6 py-12 text-paper md:px-14 md:py-16 lg:pt-[62.5px] lg:pb-[52px] lg:pl-[54px]">
        <h2 className="font-display text-3xl md:text-[40.5px]">{title}</h2>
        <p className="mt-4 max-w-2xl font-heading text-lg md:text-[25.3px] lg:mt-[21.5px] lg:leading-[31px]">{text}</p>
        <Button
          as={Link}
          to="/catalogo"
          variant="inverse"
          size="lg"
          className="mt-8 md:min-h-[58px] md:min-w-[277px] md:rounded-[25.35px] lg:mt-[63.5px] lg:pr-[43.5px] lg:text-[31.75px]"
        >
          Ver Catálogo
        </Button>
      </div>
    </div>
  );
}

function AboutContent({ about }) {
  return (
    <>
      <header className="flex flex-col items-center gap-8 md:flex-row md:items-center md:justify-between lg:relative lg:block">
        <div className="max-w-[745px] lg:relative lg:w-[745px] lg:wf-cx-519.5">
          {/* Sangría francesa: la segunda línea del título entra a la derecha como en el wireframe. */}
          <h1 className="max-w-[9ch] font-display text-5xl leading-none md:box-content md:max-w-[6.5em] md:indent-[-2.5em] md:pl-[2.5em] md:text-[90px] lg:leading-[115px]">
            {about.titulo}
          </h1>
          <p className="mt-6 text-lg md:text-2xl lg:mt-[17.5px] lg:text-[25.25px] lg:leading-[33px]">{about.texto}</p>
        </div>
        <img
          src="/assets/mascot/logo-logosinfondo.webp"
          alt=""
          width="491"
          height="491"
          className="h-auto w-48 md:w-[491px] lg:absolute lg:top-[7.5px] lg:wf-cx-1074.5 lg:aspect-489/298 lg:w-[489px] lg:object-cover lg:object-[50%_41%]"
        />
      </header>
      {about.secciones.map((section, index) => {
        const layout = SECTION_LAYOUTS[index % SECTION_LAYOUTS.length];
        return (
          <section key={section.titulo} className={`mt-24 text-center md:mt-32 ${layout.section}`}>
            <Collage images={section.imagenes} raise={layout.raise} />
            {/* El SVG centra títulos y textos 6 px a la izquierda del eje de las fotos. */}
            <h2 className={`mt-12 font-heading text-3xl md:text-[50px] lg:relative lg:wf-cx-714 ${layout.title}`}>{section.titulo}</h2>
            <p className="mx-auto mt-4 max-w-[1100px] text-lg md:text-2xl lg:relative lg:mx-0 lg:mt-[24px] lg:wf-cx-714 lg:text-[25.25px] lg:leading-[33px]">
              {section.texto}
            </p>
          </section>
        );
      })}
      <CallToCatalog title={about.llamado.titulo} text={about.llamado.texto} />
    </>
  );
}

/** «¿Quiénes Somos?» (P-01, wireframe Acerca de Nosotros) con los textos de bloques.nosotros (RF-12). */
export default function AboutPage() {
  const { status, data } = useSite();
  return (
    <div className="mx-auto max-w-page overflow-x-clip px-4 pt-12 pb-24 md:pt-20 lg:max-w-none lg:px-0 lg:pt-[100.5px] lg:pb-[160px]">
      <AsyncStatus status={status} errorText="No pudimos cargar esta página." />
      {status === 'success' && <AboutContent about={data.site.bloques.nosotros} />}
    </div>
  );
}
