import { useCallback, useId, useRef, useState } from 'react';
import { DROPDOWN_BOX_CLASS, DROPDOWN_OPTION_CLASS } from '@/components/ui/dropdown';
import { PRESENCE_RISE_CLASS } from '@/hooks/usePresence';
import { Icon } from '@/components/ui/Icon';
import { useDismiss } from '@/hooks/useDismiss';

const MOVES = {
  ArrowDown: (index, last) => Math.min(index + 1, last),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (index, last) => last,
};
const OPENING_KEYS = new Set(['ArrowDown', 'ArrowUp']);
const CHOOSING_KEYS = new Set(['Enter', ' ']);

/**
 * «Categorías» del wireframe CATÁLOGO: la caja cerrada de 300 × 40 con su triángulo y, al abrirla, la caja de despliegue
 * de Colecciones (Colección Old Money), porque ningún wireframe dibuja la lista de Categorías abierta. Sigue el patrón de
 * combobox de solo selección de WAI-ARIA: el foco queda en la caja y la opción activa se anuncia con
 * aria-activedescendant. `className` ubica la caja en la página.
 */
export function CategorySelect({ label, options, value, onChange, className = '' }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const open = activeIndex !== null;
  const close = useCallback(() => setActiveIndex(null), []);
  const comboboxRef = useRef(null);
  const boxRef = useDismiss(open, close, comboboxRef);
  const listId = useId();
  const optionId = (index) => `${listId}-${index}`;
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );
  const last = options.length - 1;

  const choose = (index) => {
    // Como el <select> nativo: repetir el valor no avisa, para no duplicar la entrada del historial.
    if (options[index].value !== value) onChange(options[index].value);
    close();
  };

  function handleKeyDown(event) {
    if (!open) {
      if (!OPENING_KEYS.has(event.key)) return;
      event.preventDefault();
      setActiveIndex(selectedIndex);
      return;
    }
    if (event.key === 'Tab') choose(activeIndex);
    else if (CHOOSING_KEYS.has(event.key)) {
      event.preventDefault();
      choose(activeIndex);
    } else if (MOVES[event.key]) {
      event.preventDefault();
      setActiveIndex(MOVES[event.key](activeIndex, last));
    }
  }

  return (
    <div
      ref={boxRef}
      className={`relative h-[59px] border-(length:--frame) border-ink bg-paper [--frame:3px] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink lg:h-10 lg:[--frame:2px] ${className}`}
    >
      {/* Bajo lg, la caja de 302×59 del wireframe móvil. Desde lg dibuja los 300×40 de escritorio y el botón la desborda
          4 px arriba y abajo para dar 48 px de área táctil. Bajo lg un nombre largo se corta en una línea antes del triángulo,
          que ocupa 46,8 px desde el borde exterior; los 54 px dejan el mismo aire que el pl-[7px]. */}
      <button
        ref={comboboxRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        onClick={() => (open ? close() : setActiveIndex(selectedIndex))}
        onKeyDown={handleKeyDown}
        className="absolute -top-(--frame) -left-(--frame) h-[59px] w-[calc(100%+2*var(--frame))] bg-transparent pl-[7px] text-left font-heading text-[35px] outline-none lg:-top-[6px] lg:h-12 lg:pb-[3px] lg:pl-[9px] lg:text-[19.5px] lg:leading-(--text-lg--line-height) max-lg:pr-[54px]"
      >
        {/* El recorte va en un span interior: overflow-hidden en el de tap-area recortaría su área táctil. */}
        <span className="tap-area max-lg:block">
          {/* Sin filtro el selector muestra su rótulo; la opción vacía se llama distinto en la lista («Todo»). */}
          <span className="max-lg:block max-lg:truncate">{options[selectedIndex]?.value ? options[selectedIndex].label : label}</span>
        </span>
      </button>
      <Icon
        name="triangle-down"
        className={`pointer-events-none absolute top-[17.3px] right-[15.2px] h-[15.75px] w-[28.58px] lg:top-[11.25px] lg:right-[14px] ${open ? 'rotate-180' : ''}`}
      />
      {open && (
        // El foco no sale de la caja al elegir con el puntero.
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          onMouseDown={(event) => event.preventDefault()}
          className={`${DROPDOWN_BOX_CLASS} absolute top-[calc(100%+var(--frame))] -left-(--frame) w-[calc(100%+2*var(--frame))] border-t-0 ${PRESENCE_RISE_CLASS}`}
        >
          {options.map((option, index) => (
            // Las opciones nunca reciben el foco: el teclado lo atiende la caja (aria-activedescendant).
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={index === selectedIndex}
              data-active={index === activeIndex || undefined}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(index)}
              className={`${DROPDOWN_OPTION_CLASS} cursor-pointer last:-mb-1`}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
