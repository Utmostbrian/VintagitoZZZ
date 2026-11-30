import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { formatCount, formatPercentPoints, formatWeekLong } from './format';

// Alto del divisor, interlineados y separaciones del wireframe 01 · Inicio (lienzo de 1440 px).
function KpiItem({ label, value, note, className = '' }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className={`group px-4 text-center lg:h-[111px] lg:pt-[13px] lg:border-l lg:border-ink lg:first:border-l-0 ${className}`}>
      <p id={labelId} className="text-[13px] leading-none font-medium uppercase text-ink">
        {label}
      </p>
      <p className="mt-[15px] text-[29px] leading-none font-semibold text-strong group-first:text-ink">{value}</p>
      <p className="mt-[17.5px] text-[11.2px] leading-none text-strong/70">{note}</p>
    </div>
  );
}

/** Los tres KPI del wireframe «Inicio»: total del periodo, promedio por semana y la mejor semana. */
export function KpiStrip({ kpis, periodLabel }) {
  return (
    <div className="grid gap-y-8 lg:mr-[43px] lg:ml-8 lg:grid-cols-[341fr_352fr_335fr]">
      <KpiItem label="Ventas totales" value={formatPrice(kpis.ventas_totales.valor)} note={`Total de ${periodLabel}`} />
      {/* El wireframe corre el texto central 9,3 px a la izquierda del eje de su columna. */}
      <KpiItem
        label="Promedio por período"
        className="lg:pr-[34.6px]"
        value={formatPrice(kpis.promedio_periodo.valor)}
        note={`${formatCount(kpis.promedio_periodo.cantidad)} períodos de ${periodLabel}`}
      />
      <KpiItem
        label="Mejor período"
        value={formatPrice(kpis.mejor_periodo.valor)}
        note={`${formatWeekLong(kpis.mejor_periodo)} · ${formatPercentPoints(kpis.mejor_periodo.porcentaje)} del total`}
      />
    </div>
  );
}
