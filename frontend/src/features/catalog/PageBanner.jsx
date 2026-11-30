import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { CARD_FRAME } from './pageContainer';

// Bajo lg, px del lienzo móvil de 892; desde lg, del SVG de 1440. Los recortes del gato son los de la caja del SVG. El
// banner de CATÁLOGO va de borde a borde y su gato móvil desborda el lienzo, que se recorta sin abrir scroll lateral; el
// de Colección ocupa el marco de la grilla de prendas.
const VARIANTS = {
  catalog: {
    mascotSrc: '/assets/mascot/gato-asomandose.webp',
    frame: 'h-[434px] border-t-[7px] border-b-4 border-ink max-lg:overflow-x-clip lg:mt-[74px] lg:h-[445px] lg:border-t-4',
    photo: 'blur-[3.5px]',
    text: 'pt-[211px] pl-[50px] lg:pt-[139.5px] lg:pl-0',
    title: 'w-fit text-[70px] lg:relative lg:mt-[2px] lg:wf-cx-388.25 lg:text-[100px]',
    subtitle: 'ml-[40px] w-fit text-[30px] lg:relative lg:-mt-[5px] lg:ml-0 lg:wf-cx-333.5 lg:text-[45px]',
    mascotBox:
      'top-[40px] left-[434px] size-[476px] lg:top-[88px] lg:h-auto lg:w-[431.82px] lg:wf-cx-1068 lg:aspect-[431.82/367.83] lg:overflow-hidden',
    mascot: 'w-full lg:absolute lg:top-[-19.2%] lg:left-[-10.9%] lg:w-[117.82%] lg:max-w-none',
  },
  collection: {
    mascotSrc: '/assets/mascot/gato-brazos-arriba.webp',
    frame: `mt-[32px] h-[296px] overflow-hidden rounded-[3px] border-4 border-ink shadow-float lg:mt-[69px] lg:h-[446px] lg:rounded-none ${CARD_FRAME.collection}`,
    photo: 'blur-[5px]',
    text: 'absolute inset-x-0 bottom-[43px] pl-[22px] lg:static lg:pt-[199px] lg:pr-8 lg:pl-[35px]',
    title: 'text-[60px] drop-shadow-[0_4px_4px_rgb(0_0_0/0.3)] lg:text-[90px]',
    titleDetail: 'block mt-[4px] ml-[126px] font-heading normal-case text-[50px] drop-shadow-[0_4px_4px_rgb(0_0_0/0.3)] lg:mt-[7.5px] lg:ml-[189px] lg:text-[75px]',
    // El marco se estira con la ventana pero su alto es fijo: el gato guarda la caja del SVG en px.
    mascotBox: '-top-[4px] left-[424.07px] h-[293.35px] w-[363.7px] overflow-hidden lg:h-[442px] lg:w-[548px] lg:wf-cx-1039.5',
    mascot: 'absolute top-[2.71%] left-[-19.68%] w-[139.27%] max-w-none',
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
    <section className={`relative isolate bg-ink ${styles.frame}`}>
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
        <img src={styles.mascotSrc} alt="" width="800" height="800" className={`h-auto ${styles.mascot}`} />
      </div>
    </section>
  );
}
