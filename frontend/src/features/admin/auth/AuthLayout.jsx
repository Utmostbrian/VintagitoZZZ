import { useLayoutEffect, useRef } from 'react';
import { PawRow } from './PawRow';

// Por debajo de esta escala el texto deja de leerse; ahí la página vuelve a desplazarse.
const MIN_CARD_SCALE = 0.55;

/** Achica la tarjeta (zoom) para que tarjeta y huellas quepan en el alto de la ventana. */
function useFitToViewport() {
  const mainRef = useRef(null);
  useLayoutEffect(() => {
    const main = mainRef.current;
    const fit = () => {
      main.style.zoom = '';
      const natural = main.offsetHeight;
      if (!natural) return;
      const rest = main.parentElement.scrollHeight - natural;
      const scale = Math.min(1, (window.innerHeight - rest) / natural);
      if (scale < 1) main.style.zoom = String(Math.max(MIN_CARD_SCALE, scale));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return mainRef;
}

function Brand({ isPageHeading, subtitle }) {
  const Heading = isPageHeading ? 'h1' : 'p';
  return (
    <div className="flex flex-col items-center px-6 pt-[30px] text-paper lg:-translate-x-0.5">
      <span className="flex h-[149px] w-[151px] items-center justify-center overflow-hidden rounded-full bg-paper">
        <img src="/assets/mascot/logoprincipal.webp" alt="" width="196" height="196" className="size-[196px] max-w-none shrink-0" />
      </span>
      <Heading className="mt-[30px] font-display text-xl leading-none">VINTAGITOZZZ</Heading>
      {subtitle && <p className="mt-[14px] font-heading text-base uppercase">{subtitle}</p>}
    </div>
  );
}

/**
 * Tarjeta negra de los wireframes «Inicio de sesión» con la fila decorativa del pie. Sin `title`
 * el formulario va sobre el negro (inicio de sesión); con `title` va en el panel blanco inferior.
 */
export function AuthLayout({ title, titleWeight = 'font-semibold', subtitle, children }) {
  const mainRef = useFitToViewport();
  return (
    <div data-admin-panel className="flex min-h-(--viewport-height) flex-col bg-paper text-ink">
      <main ref={mainRef} className="flex justify-center px-4 pt-6 md:pt-[70px]">
        <div className="flex w-full max-w-[502px] flex-col overflow-hidden rounded-[30px] bg-ink lg:translate-x-0.5">
          <Brand isPageHeading={!title} subtitle={subtitle} />
          {title ? (
            <section className="mt-4 flex min-h-[409px] flex-col items-center rounded-[20px] border-2 border-ink bg-paper pt-[28px] pr-[26px] pb-10 pl-[22px] text-center">
              <h1 className={`text-2xl ${titleWeight}`}>{title}</h1>
              {children}
            </section>
          ) : (
            children
          )}
        </div>
      </main>
      <PawRow />
    </div>
  );
}

/** Botón negro de las pantallas de recuperación («Enviar código», «Verificar», «Cambiar contraseña»). */
export function RecoveryButton({ pending, pendingLabel, labelSize = 'text-lg', minWidth = 'min-w-[141px]', children }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={`min-h-11 ${minWidth} rounded-[10px] bg-ink px-[11px] ${labelSize} font-semibold text-paper hover:bg-strong disabled:opacity-60`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Mensaje de error de los formularios de acceso, anunciado por lectores de pantalla. */
export function FormAlert({ message, className = '' }) {
  return (
    <p role="alert" className={`min-h-6 text-sm ${className}`}>
      {message}
    </p>
  );
}
