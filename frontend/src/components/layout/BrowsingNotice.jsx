import { useEffect, useId, useLayoutEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PRESENCE_FADE_CLASS, usePresence } from '@/hooks/usePresence';
import { hasAnsweredCookieNotice, saveCookieDecision, startAnalyticsIfAccepted } from '@/lib/analytics';

const BUTTON_CLASSES = 'h-[53px] flex-1 px-0! text-[26px]! lg:flex-none';

/**
 * Mientras el aviso fijo está abierto, el documento reserva su alto al pie: el navegador sube el control
 * con foco por encima del aviso y el final de la página sigue alcanzable (WCAG 2.4.11).
 */
function useReservedBottomSpace(noticeRef, visible) {
  useLayoutEffect(() => {
    const notice = noticeRef.current;
    if (!visible || !notice) return undefined;
    const rootStyle = document.documentElement.style;
    const bodyStyle = document.body.style;
    const reserve = () => {
      rootStyle.scrollPaddingBottom = `${notice.offsetHeight}px`;
      bodyStyle.paddingBottom = `${notice.offsetHeight}px`;
    };
    reserve();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(reserve) : null;
    observer?.observe(notice);
    return () => {
      observer?.disconnect();
      rootStyle.scrollPaddingBottom = '';
      bodyStyle.paddingBottom = '';
    };
  }, [noticeRef, visible]);
}

/**
 * Aviso de cookies del wireframe «cookies» (1042 × 696): tarjeta blanca de 1042 × 515 con radio 31 y el gato
 * de 240 px asomándose 59 px sobre ella. GA4 se carga solo tras «Aceptar» (TRD §5, RNF-07).
 * El archivo no lleva «Cookie» en el nombre: Brave Shields bloquea esa URL en desarrollo y la app queda en blanco.
 */
export function BrowsingNotice() {
  const [answered, setAnswered] = useState(hasAnsweredCookieNotice);
  const { mounted, presenceProps } = usePresence(!answered);
  const titleId = useId();
  // El espacio reservado se libera cuando el aviso termina de desvanecerse, no antes: así la página no salta debajo.
  useReservedBottomSpace(presenceProps.ref, mounted);
  useEffect(startAnalyticsIfAccepted, []);
  if (!mounted) return null;

  const answer = (accepted) => {
    saveCookieDecision(accepted);
    setAnswered(true);
  };

  return (
    <section
      {...presenceProps}
      aria-labelledby={titleId}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-[1042px] flex-col ${PRESENCE_FADE_CLASS}`}
    >
      <img
        src="/assets/mascot/gato-asomandose.webp"
        alt=""
        width="240"
        height="240"
        className="relative z-10 ml-[37px] -mb-[23.6px] size-24 sm:-mb-[39.33px] sm:size-40 lg:-mb-[59px] lg:size-60"
      />
      <div className="pointer-events-auto rounded-[31px] bg-paper max-lg:border-[3px] max-lg:border-ink px-6 pt-10 pb-6 sm:pt-16 lg:pt-[68px] lg:pr-[47px] lg:pb-[55px] lg:pl-[90px]">
        <h2 id={titleId} className="font-display text-lg leading-none sm:text-2xl">
          COOKIES DE NAVEGACIÓN
        </h2>
        <div className="mt-4 text-base whitespace-pre-wrap [font-variation-settings:'opsz'_14] sm:text-xl lg:mt-[22.5px] lg:text-[30px] lg:leading-[39px]">
          <p>
            Utilizamos cookies  para recordar las preferencias del usuario, mantener su sesión, analizar la navegación dentro del sitio y mejorar la experiencia.
          </p>
          <p className="mt-4 lg:mt-[39px]">
            Algunas cookies pueden recopilar información técnica como el navegador, dispositivo, páginas visitadas e interacciones realizadas.
          </p>
        </div>
        <div className="mt-6 flex gap-4 lg:mt-[19.5px] lg:ml-[118px] lg:gap-[167px]">
          <Button onClick={() => answer(true)} className={`${BUTTON_CLASSES} lg:w-[229px] lg:pr-[4.3px]!`}>
            Aceptar
          </Button>
          <Button onClick={() => answer(false)} className={`${BUTTON_CLASSES} lg:w-[228px] lg:pl-[5.6px]!`}>
            Rechazar
          </Button>
        </div>
      </div>
    </section>
  );
}
