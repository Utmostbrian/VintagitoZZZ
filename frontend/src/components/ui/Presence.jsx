import { useState } from 'react';
import { ExitingContext, usePresence } from '@/hooks/usePresence';

const isOpen = (when) => when !== null && when !== undefined && when !== false;

/**
 * Para ventanas que el padre monta solo mientras están abiertas (`{item && <Ventana />}`): al cerrar las deja
 * montadas con su último `when` hasta que termina el fundido de salida. Cada apertura monta una ventana nueva, así
 * que reabrir durante la salida no recupera lo escrito antes. `when` cerrado es null, undefined o false; 0 abre.
 */
export function Presence({ when, children }) {
  const open = isOpen(when);
  const [opening, setOpening] = useState({ open, shown: when, count: 0 });
  if (open !== opening.open || (open && when !== opening.shown)) {
    setOpening({ open, shown: open ? when : opening.shown, count: opening.count + Number(open && !opening.open) });
  }
  const { mounted, presenceProps } = usePresence(open);
  if (!mounted) return null;
  return (
    <ExitingContext value={!open}>
      <div key={opening.count} {...presenceProps} className="contents">
        {children(opening.shown)}
      </div>
    </ExitingContext>
  );
}
