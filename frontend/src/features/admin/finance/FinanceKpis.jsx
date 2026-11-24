import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';
import { formatChange } from './financePeriods';
import { formatNumber } from './reportFormat';

/** Trazos tal como los dibuja el wireframe (coordenadas absolutas del lienzo, de ahí el viewBox desplazado). */
const STROKE_ICONS = {
  trendUp: { viewBox: '329.25 267.25 48.5 32.5', strokeWidth: 3.5, paths: ['M331 298L347 282L357 290L376 269', 'M361 269H376V284'] },
  trendDown: { viewBox: '595.25 266.25 48.5 32.5', strokeWidth: 3.5, paths: ['M597 268L613 284L623 276L642 297', 'M627 297H642V282'] },
  bag: {
    viewBox: '1144.4 249.4 50 59.2',
    strokeWidth: 3.2,
    paths: [
      'M1146 268.846H1192.77L1188.83 307H1149.94L1146 268.846Z',
      'M1158.31 270.692V262.077C1158.31 259.139 1159.48 256.322 1161.55 254.244C1163.63 252.167 1166.45 251 1169.39 251C1172.32 251 1175.14 252.167 1177.22 254.244C1179.3 256.322 1180.46 259.139 1180.46 262.077V270.692',
    ],
  },
};

function StrokeIcon({ name, className }) {
  const { viewBox, strokeWidth, paths } = STROKE_ICONS[name];
  return (
    <svg viewBox={viewBox} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      {paths.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

// Tamaño y alto del ícono y sangría de cada columna medidos en el wireframe de 1440 px (columnas de 308,5/262/292/289,5 px).
const KPIS = [
  { key: 'ingresos', label: 'Ingresos', format: formatPrice, icon: <StrokeIcon name="trendUp" className="mt-[22.25px] h-[32.5px] w-[48.5px]" />, inset: 'xl:pl-[23.74%]' },
  { key: 'gastos', label: 'Gastos', format: formatPrice, icon: <StrokeIcon name="trendDown" className="mt-[21.25px] h-[32.5px] w-[48.5px]" />, inset: 'xl:pl-[calc(11.74%-1px)]' },
  { key: 'ganancia_neta', label: 'Ganancia neta', format: formatPrice, icon: <Icon name="alcancia" className="-mx-1 -mt-[7px] size-[78px]" />, inset: 'xl:pl-[calc(13.77%-1px)]' },
  { key: 'pedidos', label: 'Pedidos', format: formatNumber, icon: <StrokeIcon name="bag" className="mt-[4.4px] h-[59.2px] w-[50px]" />, inset: 'xl:pl-[calc(8.95%-1px)]' },
];

/** Franja de indicadores de P-11 con la variación contra el período anterior. */
export function FinanceKpis({ kpis }) {
  return (
    <ul aria-label="Indicadores del período" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-[308.5fr_262fr_292fr_289.5fr] xl:gap-0">
      {KPIS.map(({ key, label, format, icon, inset }) => (
        <li key={key} className={`flex min-h-[82px] items-start gap-5 text-ink xl:border-l xl:border-ink xl:first:border-l-0 ${inset}`}>
          {icon}
          <div className="pt-[5px]">
            <p className="text-[13px] leading-none font-medium uppercase text-strong">{label}</p>
            <p className="mt-1 text-[28px] leading-none font-semibold text-ink">{format(kpis[key].valor)}</p>
            <p className="mt-1.5 text-[11px] leading-none text-ink">{formatChange(kpis[key].valor, kpis[key].anterior)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
