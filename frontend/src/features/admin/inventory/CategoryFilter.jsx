import { useEffect, useId, useState } from 'react';

/** Desplegable negro «Categoría» del wireframe: «Todo» o uno o más tipos de prenda. */
export function CategoryFilter({ types, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  const toggle = (slug) => onChange(selected.includes(slug) ? selected.filter((item) => item !== slug) : [...selected, slug]);

  return (
    <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-32 items-center justify-between gap-2 rounded-t-(--radius-badge) border border-line/40 bg-paper px-3 text-sm"
      >
        Categoría
        <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <fieldset id={listId} className="absolute top-full right-0 z-20 w-32 space-y-1 bg-ink py-2 text-sm text-paper sm:left-0">
          <legend className="sr-only">Filtrar por categoría</legend>
          <label className="flex min-h-11 items-center gap-3 px-3">
            <input type="checkbox" checked={!selected.length} onChange={() => onChange([])} className="size-3.5 accent-paper" />
            Todo
          </label>
          {types.map((type) => (
            <label key={type._id} className="flex min-h-11 items-center gap-3 px-3">
              <input type="checkbox" checked={selected.includes(type.slug)} onChange={() => toggle(type.slug)} className="size-3.5 accent-paper" />
              {type.nombre}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
