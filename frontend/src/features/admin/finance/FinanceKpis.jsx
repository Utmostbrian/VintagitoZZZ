import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';
import { formatChange } from './financePeriods';
import { formatNumber } from './reportFormat';

const KPIS = [
  { key: 'ingresos', label: 'Ingresos', icon: 'trending-up', format: formatPrice },
  { key: 'gastos', label: 'Gastos', icon: 'trending-down', format: formatPrice },
  { key: 'ganancia_neta', label: 'Ganancia neta', icon: 'alcancia', format: formatPrice },
  { key: 'pedidos', label: 'Pedidos', icon: 'bag', format: formatNumber },
];

/** Franja de indicadores de P-11 con la variación contra el período anterior. */
export function FinanceKpis({ kpis }) {
  return (
    <ul aria-label="Indicadores del período" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0">
      {KPIS.map(({ key, label, icon, format }) => (
        <li key={key} className="flex items-center gap-4 xl:justify-center xl:border-l xl:border-ink xl:first:border-l-0">
          <Icon name={icon} className="size-14 text-ink" />
          <div>
            <p className="text-sm uppercase text-strong">{label}</p>
            <p className="font-heading text-3xl leading-tight text-ink">{format(kpis[key].valor)}</p>
            <p className="text-xs text-ink">{formatChange(kpis[key].valor, kpis[key].anterior)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
