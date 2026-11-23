import { Icon } from '@/components/ui/Icon';

const ICON_BUTTON =
  'flex size-11 shrink-0 items-center justify-center rounded-panel text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:text-subtle disabled:hover:bg-transparent';

export function IconButton({ icon, label, iconClassName = '', ...props }) {
  return (
    <button type="button" aria-label={label} className={ICON_BUTTON} {...props}>
      <Icon name={icon} className={`size-5 ${iconClassName}`} />
    </button>
  );
}

export function AddButton({ children, onClick }) {
  return (
    <button type="button" onClick={onClick} className="mt-5 flex min-h-11 items-center rounded-panel border border-ink px-4 text-sm hover:bg-canvas">
      {children}
    </button>
  );
}

/** Ocultar, reordenar y quitar: lo que RF-28 pide para perfiles y publicaciones. */
export function RowControls({ index, total, hidden, onChange, onMove, onRemove, children }) {
  return (
    <div className="flex shrink-0 items-center">
      {children}
      <button
        type="button"
        aria-pressed={hidden}
        onClick={() => onChange({ visible: hidden })}
        className={`flex min-h-11 items-center gap-1.5 rounded-panel px-2 text-sm ${hidden ? 'bg-ink text-paper' : 'hover:bg-canvas'}`}
      >
        <Icon name="eye" className="size-5" />
        Ocultar
      </button>
      <IconButton icon="chevron-down" iconClassName="rotate-180" label="Subir" disabled={index === 0} onClick={() => onMove(-1)} />
      <IconButton icon="chevron-down" label="Bajar" disabled={index === total - 1} onClick={() => onMove(1)} />
      <IconButton icon="trash" label="Quitar" onClick={onRemove} />
    </div>
  );
}
