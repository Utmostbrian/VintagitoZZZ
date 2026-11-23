import { useId } from 'react';

/** Tarjeta blanca del panel con título y bajada, como los bloques de P-11. */
export function Panel({ title, description, actions, children, className = '' }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`rounded-(--radius-panel) bg-paper p-5 md:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-1 text-xs text-line">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Estado de carga fallida con reintento (RNF-04: la pantalla nunca queda muda). */
export function ErrorNotice({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-(--radius-panel) border border-line p-4 text-sm">
      <p>{error?.message ?? 'No se pudo cargar la información.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-11 font-semibold underline">
          Reintentar
        </button>
      )}
    </div>
  );
}

/** Mensaje de vacío dentro de una tarjeta. */
export const EmptyNotice = ({ children }) => <p className="py-6 text-center text-sm text-line">{children}</p>;
