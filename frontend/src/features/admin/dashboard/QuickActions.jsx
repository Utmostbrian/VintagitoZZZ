import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { AddProductDialog } from '../inventory/AddProductDialog';

const ACTION_CLASS =
  'flex min-h-[72px] w-full items-center justify-center gap-3 rounded-card border-2 border-ink px-4 font-heading text-[1.35rem] text-ink hover:bg-paper';
const QUICK_LINKS = [
  { label: 'Editar mi página', to: '/admin/mi-pagina', icon: 'layout' },
  { label: 'Consultar finanzas', to: '/admin/finanzas', icon: 'bar-chart' },
  { label: 'Gestionar redes', to: '/admin/redes-sociales', icon: 'share' },
];

function QuickLink({ action }) {
  return (
    <li>
      <Link to={action.to} className={ACTION_CLASS}>
        <Icon name={action.icon} className="size-7" />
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
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
        <QuickLink action={editPage} />
        <li>
          <button type="button" onClick={() => setAdding(true)} className={ACTION_CLASS}>
            <Icon name="plus" className="size-7" />
            Añadir producto
          </button>
        </li>
        {otherLinks.map((action) => (
          <QuickLink key={action.to} action={action} />
        ))}
      </ul>
      {adding && <AddProductDialog onClose={close} onSaved={handleSaved} />}
    </nav>
  );
}
