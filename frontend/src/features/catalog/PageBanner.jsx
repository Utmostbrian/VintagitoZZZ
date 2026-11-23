import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

const VARIANTS = {
  // Catálogo: foto a todo el ancho con bordes negros arriba y abajo; el gato asoma sobre el borde inferior.
  catalog: {
    frame: 'mt-10 border-y-4 border-ink md:mt-[75px]',
    title: 'lg:text-[120px]',
    mascot: 'right-[11%] -bottom-2 w-[26%] max-w-[380px]',
  },
  // Colección: foto enmarcada en el ancho útil con borde de 4 px y sombra; el gato con brazos arriba, cortado por el marco.
  collection: {
    frame: 'mx-4 mt-10 max-w-page overflow-hidden border-4 border-ink shadow-float md:mt-[72px] lg:mx-auto',
    title: 'lg:text-[100px]',
    mascot: 'left-[50%] top-[8%] w-[45%] max-w-[580px]',
  },
};

/**
 * Banner con la foto del sitio desenfocada, el título y el gato del equipo UI
 * (wireframes CATÁLOGO y Colección). `photo` es { cloudinary_public_id, texto_alternativo }.
 */
export function PageBanner({ photo, title, subtitle, mascot, variant }) {
  const styles = VARIANTS[variant];
  return (
    <section className={`relative isolate h-[220px] bg-ink sm:h-[320px] lg:h-[441px] ${styles.frame}`}>
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {photo && (
          <ResponsiveImage
            source={photo.cloudinary_public_id}
            alt={photo.texto_alternativo ?? ''}
            width={1440}
            height={441}
            priority
            className="size-full scale-105 object-cover blur-[8px] brightness-75"
          />
        )}
      </div>
      <div className="flex h-full flex-col justify-center px-5 text-paper sm:px-10 lg:pl-[106px]">
        <h1 className={`font-display text-5xl leading-[0.9] sm:text-7xl ${styles.title}`}>{title}</h1>
        {subtitle && <p className="font-heading text-xl sm:text-3xl lg:ml-[42px] lg:text-[2.6rem]">{subtitle}</p>}
      </div>
      <img src={mascot} alt="" width="800" height="800" className={`pointer-events-none absolute h-auto ${styles.mascot}`} />
    </section>
  );
}
