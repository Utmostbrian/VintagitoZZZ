import { useEffect, useId, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const WIDTHS = { sm: 'max-w-lg', md: 'max-w-3xl', lg: 'max-w-5xl' };
const PLACEMENTS = {
  center: {
    backdrop: 'sm:items-center sm:p-6',
    frame: '',
    dialog: 'sm:rounded-(--radius-modal)',
    close: 'top-2 right-2 w-16 sm:-top-[56px] sm:-right-[38px] sm:w-[120px]',
  },
  side: {
    backdrop: 'lg:items-stretch lg:justify-start',
    frame: 'lg:flex lg:flex-col',
    dialog: 'lg:max-h-none lg:flex-1 lg:rounded-none lg:border-y-0 lg:border-l-0',
    close: 'top-2 right-2 w-16',
  },
};
const CLOSE_PAW_SRC = '/assets/mascot/pata.webp';

function PawCloseButton({ onClose, className }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Cerrar"
      className={`absolute z-10 aspect-[120/114] transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95 ${className}`}
    >
      <img src={CLOSE_PAW_SRC} alt="" width={400} height={352} className="absolute top-1/2 left-1/2 w-[104%] -translate-1/2 rotate-[35deg]" />
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute top-[66%] left-[41%] w-[39%] -translate-1/2 rotate-[15deg] text-paper">
        <path d="M24 6v36M6 24h36" stroke="currentColor" strokeWidth="8" strokeLinecap="round" fill="none" />
      </svg>
    </button>
  );
}

/**
 * Diálogo accesible: atrapa el foco, cierra con Escape o la huella de la esquina y
 * devuelve el foco al control que lo abrió (RNF-04). `size` sigue los tamaños de los wireframes.
 * `placement="side"` lo convierte en panel lateral desde lg (filtros del catálogo, RNF-03).
 */
export function Modal({ open, onClose, title, hideTitle = false, size = 'lg', placement = 'center', children, className = '' }) {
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
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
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
        className={`relative w-full ${PLACEMENTS[placement].frame} ${WIDTHS[size]}`}
      >
        <PawCloseButton onClose={onClose} className={PLACEMENTS[placement].close} />
        <div
          className={`max-h-[92dvh] overflow-y-auto rounded-t-(--radius-card) border-2 border-ink bg-paper ${PLACEMENTS[placement].dialog} ${className}`}
        >
          <h2 id={titleId} className={hideTitle ? 'sr-only' : 'px-6 pt-6 font-heading text-2xl sm:px-10'}>
            {title}
          </h2>
          {children}
        </div>
      </div>
    </div>
  );
}
