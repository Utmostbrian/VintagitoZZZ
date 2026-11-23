import { Icon } from '@/components/ui/Icon';

/** Botón de pausa y reanudación para lo que se mueve solo más de 5 s (WCAG 2.2.2). */
export function PlaybackToggle({ playing, onToggle, target, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${playing ? 'Pausar' : 'Reanudar'} ${target}`}
      className={`flex size-11 items-center justify-center rounded-full bg-ink text-paper transition-colors hover:bg-strong ${className}`}
    >
      <Icon name={playing ? 'pause' : 'play'} className="size-5" />
    </button>
  );
}
