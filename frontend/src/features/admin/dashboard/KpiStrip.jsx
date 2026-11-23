import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { formatCount, formatPercentPoints, formatWeekLong } from './format';

function KpiItem({ label, value, note }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="px-4 py-2 text-center lg:border-l lg:border-ink lg:first:border-l-0">
      <p id={labelId} className="text-[0.8rem] font-medium uppercase text-strong">
        {label}
      </p>
      <p className="mt-2 text-[1.75rem] leading-tight font-semibold text-strong">{value}</p>
      <p className="mt-2 text-[0.7rem] text-strong/70 lg:mt-[13px]">{note}</p>
    </div>
  );
}

const bestWeekOf = (weeks) => weeks.reduce((best, week) => (week.monto > best.monto ? week : best));

/** Los tres KPI del wireframe «Inicio»: total del periodo, promedio por semana y la mejor semana. */
export function KpiStrip({ weeks, total, periodLabel }) {
  const bestWeek = bestWeekOf(weeks);
  const bestShare = total ? (bestWeek.monto / total) * 100 : 0;
  return (
    <div className="grid gap-y-8 lg:mr-[43px] lg:ml-8 lg:grid-cols-[341fr_352fr_335fr]">
      <KpiItem label="Ventas totales" value={formatPrice(total)} note={`Total de ${periodLabel}`} />
      <KpiItem
        label="Promedio por período"
        value={formatPrice(total / weeks.length)}
        note={`${formatCount(weeks.length)} períodos de ${periodLabel}`}
      />
      <KpiItem
        label="Mejor período"
        value={formatPrice(bestWeek.monto)}
        note={`${formatWeekLong(bestWeek)} · ${formatPercentPoints(bestShare)} del total`}
      />
    </div>
  );
}
