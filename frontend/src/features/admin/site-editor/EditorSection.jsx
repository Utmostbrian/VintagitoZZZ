import { useId } from 'react';

/** Panel blanco de cada bloque de «Mi página», con título, ayuda y acción opcional a la derecha. */
export function EditorSection({ title, description, action, children }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-(--radius-panel) bg-paper px-4 pt-4 pb-3 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/**
 * Botón de texto de las tarjetas («Editar», «Mostrar», «Quitar») y del encabezado de cada sección. Con mouse en
 * escritorio toma la altura del texto del wireframe; en pantallas táctiles conserva 44 px (RNF-04).
 */
export function TextAction({ className = '', ...props }) {
  return <button type="button" className={`min-h-11 min-w-11 px-1 hover:underline lg:pointer-fine:min-h-0 lg:pointer-fine:min-w-0 ${className}`} {...props} />;
}
