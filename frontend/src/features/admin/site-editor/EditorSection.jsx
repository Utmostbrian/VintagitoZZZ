import { useId } from 'react';

/** Panel blanco de cada bloque de «Mi página», con título, ayuda y acción opcional a la derecha. */
export function EditorSection({ title, description, action, children }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-(--radius-panel) bg-paper px-4 py-5 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <p className="text-sm text-line">{description}</p>
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Botón de texto «Editar · Quitar» de las tarjetas y del encabezado de cada sección. */
export function TextAction({ className = '', ...props }) {
  return <button type="button" className={`min-h-11 px-1 hover:underline ${className}`} {...props} />;
}
