/**
 * Indicador de los carruseles móviles: un tramo por elemento, el negro marca el activo y cada tramo lo trae (alternativa
 * al gesto). `labels` da el nombre accesible de cada tramo y `className` su tamaño y posición en la página.
 */
export function ProgressSteps({ groupLabel, labels, active, onSelect, className = '' }) {
  return (
    <div role="group" aria-label={groupLabel} className={`flex lg:hidden ${className}`}>
      {labels.map((label, index) => (
        <button
          key={`${index}-${label}`}
          type="button"
          aria-pressed={index === active}
          aria-label={label}
          onClick={() => onSelect(index)}
          className="tap-area flex-1 cursor-pointer [--tap-width:100%]"
        >
          <span className={`block size-full transition-colors ${index === active ? 'bg-ink' : 'bg-progress-track'}`} />
        </button>
      ))}
    </div>
  );
}
