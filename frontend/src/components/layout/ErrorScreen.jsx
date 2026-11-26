import { useLayoutEffect } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import { Button } from '../ui/Button';

/**
 * Pantallas de error comunes con el mismo diseño del wireframe 404:
 * pantalla blanca sin barra ni pie, gato de error a la izquierda y textos con
 * el botón «Volver al inicio» a la derecha (cambio 41). El código de error se
 * lee de la URL (/error/:code) o del prop `code`; cuando no se reconoce, usa 404.
 *
 * Errores cubiertos: 400, 401, 403, 404, 405, 409, 422, 429, 500, 502 y 503.
 */
const ERROR_SCREENS = {
  400: {
    title: 'ERROR 400',
    headline: 'Solicitud incorrecta',
    body: 'No se pudo entender la solicitud. Verifica los datos e inténtalo de nuevo.',
  },
  401: {
    title: 'ERROR 401',
    headline: 'No autorizado',
    body: 'Inicia sesión para acceder a esta página.',
  },
  403: {
    title: 'ERROR 403',
    headline: 'Acceso denegado',
    body: 'No tienes permiso para ver esta página.',
  },
  404: {
    title: 'ERROR 404',
    headline: '¡Ups!',
    subhead: 'La página que buscas no existe',
    body: 'Lamentamos el inconveniente, inténtelo de nuevo más tarde',
  },
  405: {
    title: 'ERROR 405',
    headline: 'Método no permitido',
    body: 'Ese método no se permite en esta dirección.',
  },
  409: {
    title: 'ERROR 409',
    headline: 'Conflicto',
    body: 'La operación no se pudo completar porque algún dato ya está en uso.',
  },
  422: {
    title: 'ERROR 422',
    headline: 'Datos inválidos',
    body: 'Revisa los datos enviados y corrige los campos marcados.',
  },
  429: {
    title: 'ERROR 429',
    headline: 'Demasiadas solicitudes',
    body: 'Has enviado demasiadas peticiones. Espera un momento e inténtalo de nuevo.',
  },
  500: {
    title: 'ERROR 500',
    headline: 'Error interno del servidor',
    body: 'Algo salió mal. Inténtalo de nuevo más tarde.',
  },
  502: {
    title: 'ERROR 502',
    headline: 'Puerta de enlace incorrecta',
    body: 'El servicio no respondió. Inténtalo de nuevo más tarde.',
  },
  503: {
    title: 'ERROR 503',
    headline: 'Servicio no disponible',
    body: 'El servicio está temporalmente fuera de línea. Vuelve en unos minutos.',
  },
};

export function ErrorScreen({ code: codeProp }) {
  const { code: codeParam } = useParams() ?? {};
  const code = codeProp ?? codeParam ?? '404';
  const error = ERROR_SCREENS[code] ?? ERROR_SCREENS['404'];
  const { setChromeHidden } = useOutletContext() ?? {};

  // Antes de pintar, para que la barra y el pie no aparezcan un cuadro.
  useLayoutEffect(() => {
    if (!setChromeHidden) return undefined;
    setChromeHidden(true);
    return () => setChromeHidden(false);
  }, [setChromeHidden]);

  const isNotFound = code === '404';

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
        <h1 className="font-heading text-[44px] leading-none lg:text-[70px]">{error.title}</h1>
        {isNotFound ? (
          <>
            <p className="mt-6 font-heading text-[28px] leading-[34px] lg:mt-[48.7px] lg:text-[50px] lg:leading-[60px]">
              {error.headline}{' '}<br />
              {error.subhead}
            </p>
            <p className="mt-4 text-base font-light lg:mt-[25.9px] lg:text-2xl lg:leading-none">{error.body}</p>
          </>
        ) : (
          <>
            <p className="mt-6 font-heading text-[28px] leading-[34px] lg:mt-[48.7px] lg:text-[50px] lg:leading-[60px]">
              {error.headline}
            </p>
            <p className="mt-4 text-base font-light lg:mt-[25.9px] lg:text-2xl lg:leading-none">{error.body}</p>
          </>
        )}
        {/* 66,6 = y 578 del botón − el borde inferior del cuerpo (511,4); ml-px = x 587 − 586 del bloque. */}
        <Button
          as={Link}
          to="/"
          className="mt-8 h-[60px] w-[234px] px-0! font-sans! text-[30px]! font-bold lg:mt-[66.6px] lg:ml-px"
        >
          Volver al inicio
        </Button>
      </div>
    </section>
  );
}
