import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { BrandStrip } from './BrandStrip';

/** Portada del wireframe Home: foto de bloques.portada difuminada, gato, logotipo y franja de marcas. */
export function Hero({ cover, brands }) {
  return (
    <section aria-label="Portada">
      <div className="relative isolate flex h-[420px] items-center justify-center overflow-hidden md:h-[592px]">
        <ResponsiveImage
          source={cover.cloudinary_public_id}
          alt={cover.texto_alternativo}
          width={1200}
          height={592}
          priority
          className="absolute inset-0 -z-10 size-full scale-110 object-cover blur-[3px] grayscale-[35%]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink/25" />
        <div className="flex flex-col items-center">
          <img
            src="/assets/mascot/logo-logosinfondo.webp"
            alt=""
            width="575"
            height="575"
            className="h-auto w-52 md:-mt-24 md:w-[575px]"
          />
          <h1 className="-mt-4 font-display text-[min(2.6rem,9.5vw)] leading-none text-paper [text-shadow:0_4px_10px_rgb(0_0_0/0.55)] sm:text-6xl md:-mt-28 md:text-[4.4rem]">
            VINTAGITOZZZ
          </h1>
        </div>
      </div>
      <BrandStrip brands={brands} />
    </section>
  );
}
