import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { CATALOG_BOX } from './pageContainer';

const MASCOTS = {
  catalog: '/assets/mascot/gato-asomandose.webp',
  collection: '/assets/mascot/gato-brazos-arriba.webp',
};

// Medidas del lienzo de 1440 de los wireframes; los recortes del gato son los de la caja del SVG.
const VARIANTS = {
  catalog: {
    frame: 'mt-10 h-[220px] border-y-4 border-ink sm:h-[320px] lg:mt-[74px] lg:h-[445px]',
    photo: 'blur-[3.5px]',
    text: `${CATALOG_BOX} lg:pt-[139.5px] lg:pl-[29px]`,
    title: 'text-5xl sm:text-7xl lg:text-[100px]',
    subtitle: 'text-xl sm:text-3xl lg:-mt-[3px] lg:ml-[43px] lg:text-[45px]',
    mascotBox:
      'left-[59.17%] top-[19.8%] w-[29.99%] lg:left-[min(calc(50%+132px),calc(100%-431.82px))] lg:top-[88px] lg:w-[431.82px] aspect-[431.82/367.83] overflow-hidden',
    mascot: 'absolute top-[-19.2%] left-[-10.9%] w-[117.82%] max-w-none',
  },
  collection: {
    frame: 'mt-10 h-[220px] overflow-hidden border-4 border-ink shadow-float sm:h-[320px] lg:mt-[69px] lg:h-[446px]',
    photo: 'blur-[5px]',
    text: 'px-5 sm:px-8 lg:pt-[199px] lg:pl-[35px]',
    title: 'text-4xl drop-shadow-[0_4px_4px_rgb(0_0_0/0.3)] sm:text-6xl lg:text-[90px]',
    titleDetail: 'block ml-[15%] font-heading normal-case text-2xl drop-shadow-[0_4px_4px_rgb(0_0_0/0.3)] sm:text-5xl lg:mt-[7.5px] lg:ml-[189px] lg:text-[75px]',
    mascotBox: 'inset-0',
    mascot: 'absolute top-[1.83%] left-[42.08%] w-[60.24%] max-w-none',
  },
};

/**
 * Banner de los wireframes CATÁLOGO y Colección: foto del sitio desenfocada que se oscurece hacia
 * abajo, título y gato del equipo UI. `photo` es { cloudinary_public_id, texto_alternativo };
 * `titleDetail` es la segunda línea del título (el estilo de la colección).
 */
export function PageBanner({ photo, title, titleDetail, subtitle, variant }) {
  const styles = VARIANTS[variant];
  return (
    <section className={`relative isolate bg-paper ${styles.frame}`}>
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {photo && (
          <ResponsiveImage
            source={photo.cloudinary_public_id}
            alt={photo.texto_alternativo ?? ''}
            width={1440}
            height={445}
            priority
            className={`size-full object-cover ${styles.photo}`}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-transparent to-ink/85" />
      </div>
      <div className={`text-paper ${styles.text}`}>
        <h1 className={`font-display leading-none ${styles.title}`}>
          {title}
          {titleDetail && <> <span className={styles.titleDetail}>{titleDetail}</span></>}
        </h1>
        {subtitle && <p className={`font-heading leading-none ${styles.subtitle}`}>{subtitle}</p>}
      </div>
      <div className={`pointer-events-none absolute ${styles.mascotBox}`}>
        <img src={MASCOTS[variant]} alt="" width="800" height="800" className={`h-auto ${styles.mascot}`} />
      </div>
    </section>
  );
}
