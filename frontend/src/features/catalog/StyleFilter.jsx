import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useDismiss } from '@/hooks/useDismiss';
import { PRESENCE_RISE_CLASS, usePresence } from '@/hooks/usePresence';

// El panel solo existe bajo lg: los max-lg: ganan a los utilitarios base de Button sin depender del orden del CSS, y las
// esquinas rectas del wireframe le ganan con ! al radio común de los botones.
// El área táctil toma la mitad del hueco de 22 px entre «Aplicar» y «Quitar»: 44 px reales no caben sin pisarse.
const PANEL_BUTTON_CLASS =
  "relative mt-[22px] h-[41px] w-[204px] first:mt-[19.5px] before:absolute before:inset-x-0 before:-inset-y-[11px] before:content-[''] max-lg:min-h-0 max-lg:justify-start max-lg:rounded-none! max-lg:border-3 max-lg:border-paper max-lg:pr-0 max-lg:pl-[59px] max-lg:text-[28px]";

function StyleCheckbox({ label, checked, onChange }) {
  return (
    <label className="flex h-[51px] cursor-pointer items-center gap-[14px] font-sans text-[25px] font-bold text-paper">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-[22px] shrink-0 cursor-pointer appearance-none border-2 border-paper checked:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
      />
      {label}
    </label>
  );
}

/**
 * «Filtrar» del wireframe Catálogo móvil: la caja cerrada junto a Categorías y, abierta, el panel negro con una casilla
 * por estilo. Las casillas son un borrador: solo «Aplicar» lo lleva a la URL; «Quitar» borra el filtro de estilo y
 * Escape o un toque fuera cierran sin cambiar nada.
 */
export function StyleFilter({ styles, selected, onApply, className = '' }) {
  const [draft, setDraft] = useState(null);
  const open = draft !== null;
  const close = useCallback(() => setDraft(null), []);
  const toggleRef = useRef(null);
  const boxRef = useDismiss(open, close, toggleRef);
  const { mounted, presenceProps } = usePresence(open);
  const panelId = useId();

  const toggleStyle = (slug) => setDraft(draft.includes(slug) ? draft.filter((item) => item !== slug) : [...draft, slug]);
  const apply = (slugs) => {
    onApply(slugs);
    close();
  };

  return (
    <div ref={boxRef} className={`relative h-[65px] w-[301px] shrink-0 rounded-[4.5px] border-3 border-ink bg-paper ${className}`}>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setDraft(selected))}
        className="group tap-area z-50 flex size-full items-center pb-[4px] pl-[15px] text-left font-heading text-[35px] transition-colors aria-expanded:text-paper"
      >
        Filtrar
        <Icon
          name="triangle-down"
          className="pointer-events-none absolute top-[20.3px] right-[12.2px] h-[15.75px] w-[28.58px] transition-transform group-aria-expanded:-translate-y-[5px] group-aria-expanded:rotate-180"
        />
      </button>
      {mounted && (
        <div id={panelId} {...presenceProps} className={`absolute top-0 left-0 z-40 h-[583px] w-full bg-ink pt-[88.5px] pl-[51px] ${PRESENCE_RISE_CLASS}`}>
          <fieldset>
            <legend className="sr-only">Estilos</legend>
            <StyleCheckbox label="Todo" checked={draft?.length === 0} onChange={() => setDraft([])} />
            {styles.map((style) => (
              <StyleCheckbox
                key={style.slug}
                label={style.nombre}
                checked={draft?.includes(style.slug) ?? false}
                onChange={() => toggleStyle(style.slug)}
              />
            ))}
          </fieldset>
          <div className="-ml-[2px] flex flex-col">
            <Button variant="inverse" size="sm" onClick={() => apply(draft)} className={PANEL_BUTTON_CLASS}>
              Aplicar
            </Button>
            <Button variant="ghostOnDark" size="sm" onClick={() => apply([])} className={PANEL_BUTTON_CLASS}>
              Quitar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
