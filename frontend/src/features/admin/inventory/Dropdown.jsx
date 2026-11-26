import { useId, useRef, useState } from 'react';
import { PRESENCE_RISE_CLASS, usePresence } from '@/hooks/usePresence';

/**
 * Desplegable negro de los wireframes P-10 («Categoría ⌄», «Colección ⌄»). Con `type="radio"` se
 * elige una opción y la lista se cierra; con `type="checkbox"` se marcan varias. Escape cierra
 * solo la lista, no el diálogo que la contiene.
 */
export function Dropdown({ label, legend, type, options, onSelect }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const buttonRef = useRef(null);
  const { mounted, presenceProps } = usePresence(open);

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
    <div role="presentation" className="relative" onKeyDown={handleKeyDown} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onMouseDown={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-32 items-center gap-2 rounded-[5.5px] pl-[13px] border border-field bg-paper text-xs text-ink lg:pointer-fine:min-h-10"
      >
        {label}
        <span aria-hidden="true">⌄</span>
      </button>
      {mounted && (
        <fieldset
          id={listId}
          tabIndex={-1}
          {...presenceProps}
          className={`absolute top-[34px] left-0 z-20 w-32 bg-ink py-[4.5px] text-xs text-paper ${PRESENCE_RISE_CLASS}`}
        >
          <legend className="sr-only">{legend}</legend>
          {options.map((option) => (
            <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2.5 pl-4.5 lg:pointer-fine:min-h-7">
              <input
                type={type}
                name={listId}
                checked={option.checked}
                onChange={() => handleSelect(option.value)}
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
