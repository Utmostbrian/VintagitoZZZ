import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { ADD_PRODUCT_PARAM } from '../inventory/addProductParam';

const QUICK_ACTIONS = [
  { label: 'Editar mi página', to: '/admin/mi-pagina', icon: 'layout' },
  { label: 'Añadir producto', to: `/admin/inventario?${ADD_PRODUCT_PARAM}`, icon: 'plus' },
  { label: 'Consultar finanzas', to: '/admin/finanzas', icon: 'bar-chart' },
  { label: 'Gestionar redes', to: '/admin/redes-sociales', icon: 'share' },
];

export function QuickActions() {
  return (
    <nav aria-label="Accesos rápidos">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
        {QUICK_ACTIONS.map((action) => (
          <li key={action.to}>
            <Link
              to={action.to}
              className="flex min-h-[72px] items-center justify-center gap-3 rounded-card border-2 border-ink px-4 font-heading text-[1.35rem] text-ink hover:bg-paper"
            >
              <Icon name={action.icon} className="size-7" />
              {action.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
