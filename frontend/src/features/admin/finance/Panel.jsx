import { useId } from 'react';

/** Tarjeta blanca del panel con título y bajada, como los bloques de P-11. */
export function Panel({ title, description, actions, children, className = 'pb-6' }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`rounded-(--radius-panel) bg-paper px-6 pt-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h2>
          {description && <p className="mt-1 text-xs text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Carga en una línea de texto: el wireframe no dibuja esqueletos. */
export const LoadingNotice = ({ children }) => (
  <p role="status" className="py-6 text-sm text-strong">
    {children}
  </p>
);

/** Fallo en una línea, sin botón ni ventana emergente (RNF-04: la pantalla nunca queda muda). */
export const ErrorNotice = ({ error }) => (
  <p role="alert" className="py-6 text-sm text-ink">
    {error?.message ?? 'No se pudo cargar la información.'}
  </p>
);

/** Mensaje de vacío dentro de una tarjeta. */
export const EmptyNotice = ({ children }) => <p className="py-6 text-center text-sm text-strong">{children}</p>;
