import { Link } from 'react-router';
import { ABOUT_PATH } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useSite } from '@/context/SiteContext';
import { PRESENCE_RISE_CLASS } from '@/hooks/usePresence';

// Desde lg cada foto mide el 38 % del ancho entre los márgenes de 229 y 232 px: un tercio de la ventana o menos. Bajo lg
// mide 284 de los 892 px del lienzo móvil.
const COLLAGE_IMAGE_SIZES = '(min-width: 1024px) 33vw, 32vw';

// Cajas de los SVG Acerca de Nosotros (escritorio y móvil) por sección: separación con el texto anterior, margen
// izquierdo del collage móvil, cuánto sube la foto central sobre las laterales (37 y 64 de 503 px) y distancia de las
// fotos al título, distintas en cada sección del wireframe.
const SECTION_LAYOUTS = [
  {
    section: 'max-lg:mt-[172.3px] lg:mt-[196px]',
    collage: 'max-lg:ml-[54px]',
    raise: '-translate-y-[7.3559%]',
    title: 'max-lg:mt-[21.2px] lg:mt-[59px]',
  },
  {
    section: 'max-lg:mt-[216.3px] lg:mt-[255px]',
    collage: 'max-lg:ml-[62.986px]',
    raise: '-translate-y-[12.7237%]',
    title: 'max-lg:mt-[21.2px] lg:mt-[50px]',
  },
];

// Fotos del SVG sobre un ancho de 979: laterales de 374×502 y central de 375×503 que se monta 73 px sobre la
// izquierda y 71 px sobre la derecha. El SVG móvil dibuja el mismo collage a 742,924 px de ancho.
const COLLAGE_PHOTO_CLASSES = {
  side: 'aspect-374/502 w-[38.2022%]',
  center: 'relative z-10 -mr-[7.2523%] -ml-[7.4566%] aspect-375/503 w-[38.3044%]',
};

/** Tres fotos superpuestas (wireframe Acerca de Nosotros): la central encima y más arriba que las laterales. Desde lg
 * ocupan el ancho entre los márgenes del SVG (229 y 232 px). */
function Collage({ images, layout }) {
  return (
    <div className={`flex items-start justify-center max-lg:w-[742.924px] lg:mr-[232px] lg:ml-[229px] ${layout.collage}`}>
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
            className={`object-cover ${isCenter ? `${COLLAGE_PHOTO_CLASSES.center} ${layout.raise}` : COLLAGE_PHOTO_CLASSES.side}`}
          />
        );
      })}
    </div>
  );
}

function CallToCatalog({ title, text }) {
  return (
    <div className={`relative max-lg:mx-[38px] max-lg:mt-[351.9px] lg:mt-[308.5px] lg:mr-[273px] lg:ml-[262px] ${PRESENCE_RISE_CLASS}`}>
      {/* Va antes que la tarjeta para quedar detrás: la tarjeta le tapa las patas, como en el wireframe. */}
      <img
        src="/assets/mascot/gato-asomandose.webp"
        alt=""
        width="261"
        height="261"
        loading="lazy"
        className="absolute bottom-full left-1/2 h-auto translate-y-[19%] max-lg:w-[221.43px] max-lg:-translate-x-1/2 lg:w-[261px] lg:-translate-x-[48.07%]"
      />
      <div className="relative bg-ink text-paper max-lg:rounded-[5.38px] max-lg:px-[46px] max-lg:pt-[49px] max-lg:pb-[44px] lg:rounded-[6.34px] lg:pt-[62.5px] lg:pr-14 lg:pb-[52px] lg:pl-[54px]">
        <h2 className="font-display max-lg:text-[39.09px] lg:text-[40.5px] lg:leading-[48.6px]">{title}</h2>
        <p className="max-w-2xl font-heading max-lg:mt-[5px] max-lg:text-[25.03px] max-lg:leading-[32px] lg:mt-[22.5px] lg:text-[25.3px] lg:leading-[31px]">
          {text}
        </p>
        {/* El ! le gana al md:text-[2rem] de Button, que entre 768 y 1023 px pisaría el tamaño móvil. */}
        <Button
          as={Link}
          to="/catalogo"
          variant="inverse"
          size="lg"
          className="tap-area max-lg:mt-[42px] max-lg:min-h-[49.21px] max-lg:min-w-[235px] max-lg:rounded-[10.18px] max-lg:pr-[36.9px] max-lg:pl-[30.54px] max-lg:text-[27.05px]! lg:mt-[62.5px] lg:min-h-[58px] lg:min-w-[277px] lg:pr-[43.5px] lg:text-[31.75px]"
        >
          Ver Catálogo
        </Button>
      </div>
    </div>
  );
}

function AboutContent({ about }) {
  return (
    <div className="mobile-canvas max-lg:pt-[141px] max-lg:pb-[173px] lg:pt-[100.5px] lg:pb-[105px]">
      <header className={`relative ${PRESENCE_RISE_CLASS}`}>
        <div className="max-lg:ml-[54px] lg:ml-[147px] lg:w-[745px]">
          {/* Sangría francesa: la segunda línea del título entra a la derecha como en el wireframe. */}
          <h1 className="box-content max-w-[6.5em] -indent-[2.5em] pl-[2.5em] font-display max-lg:text-[59.5px] max-lg:leading-[76px] lg:text-[90px] lg:leading-[115px]">
            {about.titulo}
          </h1>
          <p className="max-lg:mt-[45.5px] max-lg:ml-[9px] max-lg:w-[725px] max-lg:text-[24.45px] max-lg:leading-[32px] lg:mt-[17.5px] lg:text-[25.25px] lg:leading-[33px]">
            {about.texto}
          </p>
        </div>
        <img
          src="/assets/mascot/logo-logosinfondo.webp"
          alt=""
          width="491"
          height="491"
          className="absolute aspect-489/298 h-auto object-cover object-[50%_41%] max-lg:-top-[8px] max-lg:right-[77px] max-lg:w-[264px] lg:top-[7.5px] lg:right-[121px] lg:w-[489px]"
        />
      </header>
      {about.secciones.map((section, index) => {
        const layout = SECTION_LAYOUTS[index % SECTION_LAYOUTS.length];
        return (
          <section key={section.titulo} className={`text-center ${layout.section} ${PRESENCE_RISE_CLASS}`}>
            <Collage images={section.imagenes} layout={layout} />
            {/* El SVG de escritorio centra títulos y textos 6 px a la izquierda del centro; el móvil corre los textos 12 px. */}
            <h2 className={`font-heading max-lg:text-[55.76px] lg:relative lg:-left-[6px] lg:text-[50px] lg:leading-[60px] ${layout.title}`}>{section.titulo}</h2>
            <p className="relative mx-auto max-lg:-left-[12px] max-lg:mt-[21px] max-lg:w-[760px] max-lg:text-[28.8px] max-lg:leading-[36px] lg:-left-[6px] lg:mt-[24px] lg:max-w-[1100px] lg:text-[25.25px] lg:leading-[33px]">
              {section.texto}
            </p>
          </section>
        );
      })}
      <CallToCatalog title={about.llamado.titulo} text={about.llamado.texto} />
    </div>
  );
}

function AboutSeo({ about }) {
  return (
    <SeoHead path={ABOUT_PATH} title={about.titulo} description={about.texto} breadcrumbs={[{ name: about.titulo, path: ABOUT_PATH }]} />
  );
}

/** «¿Quiénes Somos?» (P-01, wireframes Acerca de Nosotros de escritorio y móvil) con los textos de bloques.nosotros (RF-12). */
export default function AboutPage() {
  const { status, data } = useSite();
  return (
    <div className="overflow-x-clip">
      <AsyncStatus status={status} errorText="No pudimos cargar esta página." />
      {status === 'success' && (
        <>
          <AboutSeo about={data.site.bloques.nosotros} />
          <AboutContent about={data.site.bloques.nosotros} />
        </>
      )}
    </div>
  );
}
