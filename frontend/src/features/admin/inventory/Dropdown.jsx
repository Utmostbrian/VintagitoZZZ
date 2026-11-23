import { useId, useRef, useState } from 'react';

/**
 * Desplegable negro de los wireframes P-10 («Categoría ⌄», «Colección ⌄»). Con `type="radio"` se
 * elige una opción y la lista se cierra; con `type="checkbox"` se marcan varias. Escape cierra
 * solo la lista, no el diálogo que la contiene. `className` fija el ancho de la caja del wireframe.
 */
export function Dropdown({ label, legend, type, options, onSelect, className = 'w-32' }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef(null);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  function handleKeyDown(event) {
    if (!open || event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  }

  function handleSelect(value) {
    onSelect(value);
    if (type === 'radio') close();
  }

  return (
    <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onKeyDown={handleKeyDown}
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-11 items-center justify-center gap-2 rounded-[5.5px] border border-field bg-paper text-xs text-ink lg:pointer-fine:min-h-10 ${className}`}
      >
        {label}
        <span aria-hidden="true">⌄</span>
      </button>
      {open && (
        <fieldset id={listId} className="absolute top-[34px] left-0 z-20 w-32 bg-ink py-[4.5px] text-xs text-paper">
          <legend className="sr-only">{legend}</legend>
          {options.map((option) => (
            <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2.5 pl-4.5 lg:pointer-fine:min-h-7">
              <input
                type={type}
                name={listId}
                checked={option.checked}
                onChange={() => handleSelect(option.value)}
                onKeyDown={handleKeyDown}
                className="size-2 shrink-0 appearance-none border border-paper checked:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
