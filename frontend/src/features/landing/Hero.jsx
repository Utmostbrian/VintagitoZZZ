import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { BrandStrip } from './BrandStrip';

/**
 * Portada del wireframe Home: foto de bloques.portada difuminada y teñida, logotipo, nombre y franja de marcas.
 * Desde lg cada pieza conserva su tamaño del SVG y su centro cae en la misma fracción del ancho; bajo lg van en sus cajas
 * del lienzo de 892 px de «01 · Home — MÓVIL».
 */
export function Hero({ cover, brands }) {
  return (
    <section aria-label="Portada" className="relative">
      <div className="relative isolate overflow-hidden max-lg:h-[471px] lg:h-[594px]">
        <ResponsiveImage
          source={cover.cloudinary_public_id}
          alt={cover.texto_alternativo}
          width={1526}
          height={595}
          priority
          className="absolute inset-0 -z-10 size-full scale-x-[1.06] object-cover blur-[3.5px] lg:origin-[51.4%_50%]"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-hero-tint mix-blend-multiply" />
        <div className="absolute inset-0">
          <img
            src="/assets/mascot/logo-logosinfondo.webp"
            alt=""
            width="576"
            height="472"
            className="absolute aspect-576/472 object-cover object-bottom max-lg:top-[21px] max-lg:left-[239px] max-lg:w-[415px] lg:top-[22px] lg:w-[576px] lg:wf-cx-704"
          />
          <h1 className="absolute font-display leading-none text-paper [text-shadow:0_4px_4px_rgb(0_0_0/0.3)] max-lg:top-[289.5px] max-lg:left-[265px] max-lg:text-[40px] lg:top-[391px] lg:text-[70px] lg:wf-cx-711">
            VINTAGITOZZZ
          </h1>
        </div>
      </div>
      <BrandStrip brands={brands} />
    </section>
  );
}
