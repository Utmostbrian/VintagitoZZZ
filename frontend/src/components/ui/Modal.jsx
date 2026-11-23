import { useEffect, useId, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const WIDTHS = { sm: 'max-w-lg', md: 'max-w-3xl', lg: 'max-w-[1079px]' };
const PLACEMENTS = {
  center: {
    backdrop: 'sm:items-center sm:px-16 sm:pt-[104px] sm:pb-6',
    frame: '',
    dialog: 'sm:max-h-[calc(100dvh-128px)] sm:rounded-(--radius-modal)',
    close: 'sm:absolute sm:top-[var(--paw-top,-80.05px)] sm:right-[var(--paw-right,-60.22px)] sm:m-0 sm:w-[168.14px]',
  },
  side: {
    backdrop: 'lg:items-stretch lg:justify-start',
    frame: 'lg:flex lg:flex-col',
    dialog: 'lg:max-h-none lg:flex-1 lg:rounded-none lg:border-y-0 lg:border-l-0',
    close: '',
  },
};
const CLOSE_PAW_SRC = '/assets/mascot/pata.webp';
// Cuenta global: con modales anidados el orden de limpieza de React no es fiable para restaurar el scroll.
let openModalCount = 0;

function PawCloseButton({ onClose, className }) {
  const clipId = useId();
  return (
    <button type="button" onClick={onClose} aria-label="Cerrar" className={`pointer-events-none z-10 m-1 w-[84px] shrink-0 self-end transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95 ${className}`}>
      <svg viewBox="1155.08 835 168.14 161.41" aria-hidden="true" className="block w-full">
        <defs>
          <clipPath id={clipId}>
            <rect x="1204.55" y="835" width="130.934" height="117.051" />
          </clipPath>
        </defs>
        <g className="pointer-events-auto" transform="rotate(24.9954 1204.55 835)">
          <image href={CLOSE_PAW_SRC} x="1161.392" y="782.357" width="219.34" height="219.34" clipPath={`url(#${clipId})`} />
        </g>
        <g className="pointer-events-auto" fill="none" stroke="white" strokeWidth="9" strokeLinecap="round">
          <path d="M1231.5 918.051C1231.5 918.051 1228.26 924.784 1234 938.552C1239.74 952.32 1244 952.052 1244 952.052" />
          <path d="M1250.5 926.551C1250.5 926.551 1249.53 932.675 1235 936.051C1220.47 939.428 1211.5 934.551 1211.5 934.551" />
        </g>
      </svg>
    </button>
  );
}

/**
 * Diálogo accesible: atrapa el foco, cierra con Escape o la huella de la esquina y
 * devuelve el foco al control que lo abrió (RNF-04). `size` sigue los tamaños de los wireframes.
 * `placement="side"` lo convierte en panel lateral desde lg (filtros del catálogo, RNF-03).
 * `frameClassName` reemplaza el ancho de `size` cuando un wireframe fija la medida exacta del diálogo;
 * puede mover la huella de cierre con las variables `--paw-top` y `--paw-right`. `showClose={false}` la quita
 * cuando el wireframe no la dibuja; el diálogo sigue cerrando con Escape y con el fondo.
 */
export function Modal({ open, onClose, title, hideTitle = false, size = 'lg', placement = 'center', children, className = '', frameClassName, showClose = true }) {
  const dialogRef = useRef(null);
  const titleId = useId();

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

  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-50 flex items-end justify-center bg-overlay p-0 ${PLACEMENTS[placement].backdrop}`}>
      <button type="button" aria-label="Cerrar" tabIndex={-1} className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full ${PLACEMENTS[placement].frame} ${frameClassName ?? WIDTHS[size]}`}
      >
        <div
          className={`flex max-h-[92dvh] flex-col overflow-hidden rounded-t-(--radius-card) border-3 border-ink bg-paper ${PLACEMENTS[placement].dialog}`}
        >
          {showClose && <PawCloseButton onClose={onClose} className={PLACEMENTS[placement].close} />}
          <div className={`min-h-0 flex-1 overflow-y-auto ${className}`}>
            <h2 id={titleId} className={hideTitle ? 'sr-only' : 'px-6 pt-6 font-heading text-2xl sm:px-10'}>
              {title}
            </h2>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
