import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { BrandStrip } from './BrandStrip';

/**
 * Portada del wireframe Home: foto de bloques.portada difuminada y teñida, logotipo, nombre y franja de marcas.
 * Desde lg cada pieza conserva su tamaño del SVG y su centro cae en la misma fracción del ancho; en pantallas chicas se apilan al centro.
 */
export function Hero({ cover, brands }) {
  return (
    <section aria-label="Portada" className="relative">
      <div className="relative isolate flex h-[420px] items-center justify-center overflow-hidden md:h-[594px]">
        <ResponsiveImage
          source={cover.cloudinary_public_id}
          alt={cover.texto_alternativo}
          width={1526}
          height={595}
          priority
          className="absolute inset-0 -z-10 size-full scale-x-[1.06] object-cover blur-[3.5px] lg:origin-[51.4%_50%]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-tint mix-blend-multiply" />
        <div className="flex flex-col items-center lg:absolute lg:inset-0 lg:block">
          <img
            src="/assets/mascot/logo-logosinfondo.webp"
            alt=""
            width="576"
            height="472"
            className="aspect-576/472 w-52 object-cover object-bottom md:w-[576px] lg:absolute lg:top-[22px] lg:w-[576px] lg:wf-cx-704"
          />
          <h1 className="-mt-2 font-display text-[min(2.6rem,9.5vw)] leading-none text-paper [text-shadow:0_4px_4px_rgb(0_0_0/0.3)] sm:text-6xl md:-mt-6 md:text-[70px] lg:absolute lg:top-[391px] lg:mt-0 lg:wf-cx-711">
            VINTAGITOZZZ
          </h1>
        </div>
      </div>
      <BrandStrip brands={brands} />
    </section>
  );
}
