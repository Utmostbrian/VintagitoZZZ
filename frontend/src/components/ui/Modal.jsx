import { useEffect, useId, useRef } from 'react';
import { Icon } from './Icon';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Diálogo accesible: atrapa el foco, cierra con Escape o el botón de la esquina y
 * devuelve el foco al control que lo abrió (RNF-04). `size` sigue los tamaños de los wireframes.
 */
export function Modal({ open, onClose, title, hideTitle = false, size = 'lg', children, className = '' }) {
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
  const widths = { sm: 'max-w-lg', md: 'max-w-3xl', lg: 'max-w-5xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-0 sm:items-center sm:p-6">
      <button type="button" aria-label="Cerrar" tabIndex={-1} className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-(--radius-card) border-2 border-ink bg-paper sm:rounded-(--radius-modal) ${widths[size]} ${className}`}
      >
        <h2 id={titleId} className={hideTitle ? 'sr-only' : 'px-6 pt-6 font-heading text-2xl sm:px-10'}>
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 z-10 flex size-12 items-center justify-center rounded-full bg-ink text-paper sm:top-4 sm:right-4"
        >
          <Icon name="x" className="size-6" />
        </button>
        {children}
      </div>
    </div>
  );
}
