import { useId } from 'react';
import { Icon } from '@/components/ui/Icon';

const TONES = {
  dark: { label: 'mb-1 block pl-[7px] text-sm text-paper', box: 'h-[47px] bg-paper focus-within:outline-paper' },
  light: { label: 'sr-only', box: 'h-[50px] border-2 border-ink bg-paper focus-within:outline-ink' },
};

/** Campo con ícono y separador vertical de los formularios de acceso (íconos mail y lock). */
export function IconField({ label, icon, tone = 'dark', className = '', ...inputProps }) {
  const id = useId();
  const styles = TONES[tone];
  return (
    <div className={className}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={`flex items-center rounded-[10px] text-ink focus-within:outline-3 focus-within:outline-offset-2 ${styles.box}`}>
        <Icon name={icon} className="mx-4 size-7 text-muted" />
        <span aria-hidden="true" className="h-8 border-l border-ink" />
        <input id={id} className="h-full min-w-0 flex-1 rounded-r-[10px] bg-transparent px-3 text-base outline-none" {...inputProps} />
      </div>
    </div>
  );
}
