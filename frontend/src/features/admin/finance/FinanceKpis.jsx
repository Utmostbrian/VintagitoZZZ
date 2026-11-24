import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';
import { formatChange } from './financePeriods';
import { formatNumber } from './reportFormat';

// Tamaño y alto del ícono y sangría de cada columna medidos en el wireframe de 1440 px (columnas de 308,5/262/292/289,5 px).
const KPIS = [
  { key: 'ingresos', label: 'Ingresos', format: formatPrice, icon: <Icon name="trending-up-kpi" className="mt-[22.25px] h-[32.5px] w-[48.5px]" />, inset: 'xl:pl-[23.74%]' },
  { key: 'gastos', label: 'Gastos', format: formatPrice, icon: <Icon name="trending-down-kpi" className="mt-[21.25px] h-[32.5px] w-[48.5px]" />, inset: 'xl:pl-[calc(11.74%-1px)]' },
  { key: 'ganancia_neta', label: 'Ganancia neta', format: formatPrice, icon: <Icon name="alcancia" className="-mx-1 -mt-[7px] size-[78px]" />, inset: 'xl:pl-[calc(13.77%-1px)]' },
  { key: 'pedidos', label: 'Pedidos', format: formatNumber, icon: <Icon name="bag-kpi" className="mt-[4.4px] h-[59.2px] w-[50px]" />, inset: 'xl:pl-[calc(8.95%-1px)]' },
];

/** Franja de indicadores de P-11 con la variación contra el período anterior. */
export function FinanceKpis({ kpis }) {
  return (
    <ul aria-label="Indicadores del período" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-[308.5fr_262fr_292fr_289.5fr] xl:gap-0">
      {KPIS.map(({ key, label, format, icon, inset }) => (
        <li key={key} className={`flex min-h-[82px] items-start gap-5 text-ink xl:border-l xl:border-ink xl:first:border-l-0 ${inset}`}>
          {icon}
          <div className="pt-[5.5px]">
            <p className="text-[13px] leading-none uppercase text-strong">{label}</p>
            <p className="mt-[5px] text-[28px] leading-none font-semibold text-ink">{format(kpis[key].valor)}</p>
            <p className="mt-[5.5px] text-[11.25px] leading-none text-ink">{formatChange(kpis[key].valor, kpis[key].anterior)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
