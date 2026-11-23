import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';
import { formatChange } from './financePeriods';
import { formatNumber } from './reportFormat';

const KPIS = [
  { key: 'ingresos', label: 'Ingresos', icon: 'trending-up', iconSize: 'size-16', format: formatPrice },
  { key: 'gastos', label: 'Gastos', icon: 'trending-down', iconSize: 'size-16', format: formatPrice },
  { key: 'ganancia_neta', label: 'Ganancia neta', icon: 'alcancia', iconSize: 'size-20', format: formatPrice },
  { key: 'pedidos', label: 'Pedidos', icon: 'bag', iconSize: 'size-18', format: formatNumber },
];

/** Franja de indicadores de P-11 con la variación contra el período anterior. */
export function FinanceKpis({ kpis }) {
  return (
    <ul aria-label="Indicadores del período" className="mb-5.5 grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-0">
      {KPIS.map(({ key, label, icon, iconSize, format }) => (
        <li key={key} className="flex items-center gap-4 xl:min-h-20 xl:justify-center xl:border-l xl:border-ink xl:first:border-l-0">
          <Icon name={icon} className={`${iconSize} shrink-0 text-ink`} />
          <div>
            <p className="text-[0.8rem] uppercase text-strong">{label}</p>
            <p className="font-heading text-[1.75rem] leading-tight text-ink">{format(kpis[key].valor)}</p>
            <p className="text-xs text-ink">{formatChange(kpis[key].valor, kpis[key].anterior)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
