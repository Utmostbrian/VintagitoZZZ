import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { Presence } from '@/components/ui/Presence';
import { AddProductDialog } from '../inventory/AddProductDialog';

const ACTION_CLASS =
  'flex min-h-[73px] w-full items-center justify-center gap-3 rounded-[20px] border-2 border-ink px-4 font-heading text-[1.35rem] text-ink hover:bg-paper lg:justify-start';
// Ícono, caja y sangría de cada acceso tal como los dibuja el wireframe 01 (no comparten medidas).
const QUICK_LINKS = [
  { label: 'Editar mi página', to: '/admin/mi-pagina', icon: 'layout-action', iconSize: 'size-[29.7px]', placement: 'lg:pl-[26px] lg:gap-[15px]' },
  { label: 'Consultar finanzas', to: '/admin/finanzas', icon: 'bar-chart-action', iconSize: 'h-[28.92px] w-[27.33px]', placement: 'lg:pl-[21px] lg:gap-[7px]' },
  { label: 'Gestionar redes', to: '/admin/redes-sociales', icon: 'share-action', iconSize: 'h-[29.5px] w-[26.58px]', placement: 'lg:pl-[29px] lg:gap-[11px]' },
];
const ADD_PLACEMENT = 'lg:pl-[23px] lg:gap-[10px]';

function QuickLink({ action }) {
  return (
    <li>
      <Link to={action.to} className={`${ACTION_CLASS} ${action.placement}`}>
        <Icon name={action.icon} className={action.iconSize} />
        {action.label}
      </Link>
    </li>
  );
}

/** Accesos rápidos de Inicio; «Añadir producto» abre el alta sobre la misma página (wireframe 01). */
export function QuickActions({ onProductAdded }) {
  const [adding, setAdding] = useState(false);
  // Estable: Modal vuelve a enfocar su primer control cada vez que cambia onClose.
  const close = useCallback(() => setAdding(false), []);
  const [editPage, ...otherLinks] = QUICK_LINKS;

  function handleSaved() {
    close();
    onProductAdded();
  }

  return (
    <nav aria-label="Accesos rápidos">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-[41px]">
        <QuickLink action={editPage} />
        <li>
          <button type="button" onClick={() => setAdding(true)} className={`${ACTION_CLASS} ${ADD_PLACEMENT}`}>
            <Icon name="plus-action" className="size-[21.2px]" />
            Añadir producto
          </button>
        </li>
        {otherLinks.map((action) => (
          <QuickLink key={action.to} action={action} />
        ))}
      </ul>
      <Presence when={adding}>{() => <AddProductDialog onClose={close} onSaved={handleSaved} />}</Presence>
    </nav>
  );
}
