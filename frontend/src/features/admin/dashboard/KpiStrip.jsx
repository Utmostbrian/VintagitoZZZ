import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { describeChange, formatCount, formatPercentPoints } from './format';

/** Los seis KPI de RF-27 en el orden de la lista del PRD («KPI del dashboard»). */
const KPIS = [
  { key: 'ventas', label: () => 'Ventas totales', format: formatPrice },
  { key: 'ganancia', label: () => 'Ganancia', format: formatPrice },
  { key: 'pedidos_pendientes', label: () => 'Pedidos pendientes', format: formatCount },
  { key: 'prendas_disponibles', label: () => 'Prendas disponibles', format: formatCount },
  { key: 'sell_through', label: () => 'Sell-through', format: formatPercentPoints, inPoints: true },
  { key: 'prendas_antiguas', label: (kpi) => `Prendas con más de ${kpi.umbral_dias} días`, format: formatCount },
];

function KpiItem({ label, value, notes }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="px-4 py-2 text-center lg:border-l lg:border-ink lg:nth-[3n+1]:border-l-0">
      <p id={labelId} className="text-[0.8rem] font-medium uppercase text-strong">
        {label}
      </p>
      <p className="mt-2 text-[1.75rem] leading-tight font-semibold text-strong">{value}</p>
      {notes.map((note) => (
        <p key={note} className="mt-2 text-[0.7rem] text-strong/70">
          {note}
        </p>
      ))}
    </div>
  );
}

export function KpiStrip({ kpis }) {
  return (
    <div className="grid gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {KPIS.map(({ key, label, format, inPoints }) => {
        const kpi = kpis[key];
        const notes = [describeChange(kpi, { inPoints })];
        if (kpi.prendas_sin_costo) notes.push(`${formatCount(kpi.prendas_sin_costo)} prendas sin costo quedaron fuera`);
        return <KpiItem key={key} label={label(kpi)} value={format(kpi.valor)} notes={notes} />;
      })}
    </div>
  );
}
