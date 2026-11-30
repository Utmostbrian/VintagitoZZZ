import { useContext, useEffect, useId, useRef } from 'react';
import { ExitingContext, PRESENCE_FADE_CLASS, usePresence } from '@/hooks/usePresence';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const CLOSE_PAW_SRC = '/assets/mascot/pata.webp';
// La X del equipo UI viene en negro; el wireframe la pinta en blanco sobre la pata. Va con un filtro SVG
// porque WebKit (Safari, iOS) ignora el filter de CSS en un <image> dentro de un SVG.
const CLOSE_CROSS_SRC = '/assets/mascot/fokin-x.svg';
// Cuenta global: con modales anidados el orden de limpieza de React no es fiable para restaurar el scroll.
let openModalCount = 0;

function PawCloseButton({ onClose, className }) {
  const clipId = useId();
  const whiteFilterId = useId();
  return (
    <button type="button" onClick={onClose} aria-label="Cerrar" className={`pointer-events-none z-10 m-1 w-[84px] shrink-0 self-end transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95 ${className}`}>
      <svg viewBox="1155.08 835 168.14 161.41" aria-hidden="true" className="block w-full">
        <defs>
          <clipPath id={clipId}>
            <rect x="1204.55" y="835" width="130.934" height="117.051" />
          </clipPath>
          <filter id={whiteFilterId}>
            <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0" />
          </filter>
        </defs>
        <g className="pointer-events-auto" transform="rotate(24.9954 1204.55 835)">
          <image href={CLOSE_PAW_SRC} x="1161.392" y="782.357" width="219.34" height="219.34" clipPath={`url(#${clipId})`} />
        </g>
        <g className="pointer-events-auto">
          <image href={CLOSE_CROSS_SRC} x="1204.55" y="908.61" width="52.88" height="52.88" filter={`url(#${whiteFilterId})`} />
        </g>
      </svg>
    </button>
  );
}

/**
 * Ventana emergente del wireframe (tarjeta de 1076 px con la huella en la esquina): atrapa el foco,
 * cierra con Escape o la huella y devuelve el foco al control que la abrió (RNF-04). El wireframe no
 * tiene título visible, así que `title` solo nombra el diálogo para lectores de pantalla. Desde lg la
 * tarjeta guarda los 184 px a la izquierda y 177 px a la derecha del wireframe y se estira con la ventana. Un `frame` con
 * `mobile-canvas` se dibuja bajo lg en el lienzo móvil: ahí la huella va siempre en la esquina y toda su caja recibe el
 * toque, porque la pata sola queda por debajo de 44 px en un teléfono de 320.
 * Las ventanas del panel se anclan a su rect del SVG con `WIREFRAME_DIALOG_FRAME` en su `frame` y las que no
 * dibujan la huella usan `hideClose`. Todas traen sus medidas en `classNames`: `frame` y `box` reemplazan el ancho
 * y el marco de la tarjeta y `title` muestra el título con su estilo. Un `frame` puede mover la huella con las
 * variables `--paw-top`, `--paw-right` y `--paw-width` y cambiar el alto máximo de la tarjeta con `--modal-max-height`.
 */
export function Modal({ open: requestedOpen, onClose, title, children, className = '', hideClose = false, classNames = {} }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const exiting = useContext(ExitingContext);
  const open = requestedOpen && !exiting;
  const { mounted, presenceProps } = usePresence(open);

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const dialog = dialogRef.current;
    dialog?.querySelector(FOCUSABLE)?.focus();
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !dialog) return;
      const focusables = [...dialog.querySelectorAll(FOCUSABLE)];
      const first = focusables[0];
      const last = focusables.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    openModalCount += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      openModalCount -= 1;
      if (!openModalCount) document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;
  return (
    <div
      {...presenceProps}
      className={`group fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:px-16 sm:pt-[104px] sm:pb-6 lg:px-0 ${PRESENCE_FADE_CLASS}`}
    >
      {/* Bajo lg el oscuro va del borde inferior de la cabecera al superior del pie (Ventana MÓVIL) para dejar la barra a la
          vista; el botón sigue cubriendo toda la pantalla para cerrar con un clic fuera de la ventana. */}
      <button
        type="button"
        aria-label="Cerrar"
        tabIndex={-1}
        className="absolute inset-0 cursor-default before:absolute before:inset-0 before:bg-overlay max-lg:before:fixed max-lg:before:top-[max(0px,anchor(--site-header_bottom,0px))] max-lg:before:bottom-[max(0px,anchor(--site-footer_top,0px))]"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full ${classNames.frame ?? 'lg:mx-[180.5px] lg:w-auto lg:min-w-0 lg:flex-1'}`}
      >
        <div
          className={`flex max-h-[calc(var(--viewport-height)*0.92)] flex-col transition-[translate] starting:translate-y-2 group-data-closing:translate-y-2 overflow-hidden rounded-t-(--radius-card) border-3 border-ink bg-paper sm:max-h-[var(--modal-max-height,calc(var(--viewport-height)-128px))] ${classNames.box ?? 'sm:rounded-(--radius-modal)'}`}
        >
          {!hideClose && (
            <PawCloseButton onClose={onClose} className="sm:absolute sm:top-[var(--paw-top,-80.05px)] sm:right-[var(--paw-right,-60.22px)] sm:m-0 sm:w-[var(--paw-width,168.14px)] max-lg:in-[.mobile-canvas]:pointer-events-auto max-lg:in-[.mobile-canvas]:absolute max-lg:in-[.mobile-canvas]:top-[var(--paw-top,-80.05px)] max-lg:in-[.mobile-canvas]:right-[var(--paw-right,-60.22px)] max-lg:in-[.mobile-canvas]:m-0 max-lg:in-[.mobile-canvas]:w-[var(--paw-width,168.14px)] max-lg:in-[.mobile-canvas]:min-h-[calc(44px/var(--design-scale))]"
            />
          )}
          <div className={`min-h-0 flex-1 overflow-y-auto ${className}`}>
            <h2 id={titleId} className={classNames.title ?? 'sr-only'}>
              {title}
            </h2>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
