import { Icon } from '@/components/ui/Icon';
import { FILTER_LABELS, filterValueLabel } from './filterLabels';

/** Filtros aplicados como etiquetas; cada una se quita sin recargar la página (RF-02). */
export function ActiveFilterChips({ active, names, onRemove }) {
  if (!active.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Filtros aplicados">
      {active.map((filter) => {
        const text = `${FILTER_LABELS[filter.key]}: ${filterValueLabel(filter, names)}`;
        return (
          <li key={`${filter.key}-${filter.value}`}>
            <button
              type="button"
              onClick={() => onRemove(filter.key, filter.value)}
              aria-label={`Quitar filtro ${text}`}
              className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-paper px-4 hover:bg-canvas"
            >
              {text}
              <Icon name="x" className="size-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
