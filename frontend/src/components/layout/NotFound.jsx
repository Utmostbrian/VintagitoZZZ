import { useLayoutEffect } from 'react';
import { Link, useOutletContext } from 'react-router';
import { Button } from '../ui/Button';

/**
 * 404 del wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA» (1440 × 900): pantalla blanca sin barra ni pie,
 * el gato de error a la izquierda y los textos con el botón «Volver al inicio» a la derecha (cambio 41). Las
 * alturas lg salen de las líneas base del SVG (282, 390, 450 y 507,55) con el ascendente y el descendente de
 * cada fuente; el botón (234 × 60 en x = 587, y = 578) va en la columna de los textos para quedar alineado
 * con ellos a cualquier ancho.
 */
export function NotFound() {
  const { setChromeHidden } = useOutletContext() ?? {};
  // Antes de pintar, para que la barra y el pie no aparezcan un cuadro.
  useLayoutEffect(() => {
    if (!setChromeHidden) return undefined;
    setChromeHidden(true);
    return () => setChromeHidden(false);
  }, [setChromeHidden]);

  return (
    <section data-not-found className="relative flex min-h-(--viewport-height) flex-col items-center justify-center gap-6 px-4 py-12 text-center lg:block lg:h-[900px] lg:p-0 lg:text-left">
      <img
        src="/assets/mascot/error.webp"
        alt=""
        width="552"
        height="552"
        className="w-56 sm:w-72 lg:absolute lg:top-[139px] lg:w-[552px] lg:wf-cx-306"
      />
      <div className="lg:absolute lg:top-[222.8px] lg:w-[672px] lg:wf-cx-922 lg:whitespace-nowrap">
        <h1 className="font-heading text-[44px] leading-none lg:text-[70px]">ERROR 404</h1>
        <p className="mt-6 font-heading text-[28px] leading-[34px] lg:mt-[48.7px] lg:text-[50px] lg:leading-[60px]">
          ¡Ups!{' '}
          <br />
          Parece que la página no funciona
        </p>
        <p className="mt-4 text-base font-light lg:mt-[25.9px] lg:text-2xl lg:leading-none">
          Lamentamos el inconveniente, inténtelo de nuevo más tarde
        </p>
        {/* 66,6 = y 578 del botón − el borde inferior de «Lamentamos…» (511,4); ml-px = x 587 − 586 del bloque. */}
        <Button
          as={Link}
          to="/"
          className="mt-8 h-[60px] w-[234px] rounded-[20px]! px-0! font-sans! text-[30px]! font-bold lg:mt-[66.6px] lg:ml-px"
        >
          Volver al inicio
        </Button>
      </div>
    </section>
  );
}
