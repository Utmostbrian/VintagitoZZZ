import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { EmptyNotice } from './Panel';
import { formatNumber } from './reportFormat';

const UNCATEGORIZED = 'Sin categoría';
const RADIUS = 48;
const STROKE = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Escala de grises del wireframe; si hay más categorías se repite.
const SHADES = [
  { stroke: 'stroke-ink', swatch: 'bg-ink' },
  { stroke: 'stroke-chart-secondary', swatch: 'bg-chart-secondary' },
  { stroke: 'stroke-chart-tertiary', swatch: 'bg-chart-tertiary' },
  { stroke: 'stroke-subtle', swatch: 'bg-subtle' },
  { stroke: 'stroke-line', swatch: 'bg-line' },
];

function toSegments(categories, total) {
  const gap = categories.length > 1 ? STROKE : 0;
  let offset = 0;
  return categories.map((category, index) => {
    const share = category.monto / total;
    const segment = { ...category, share, shade: SHADES[index % SHADES.length], offset, length: Math.max(share * CIRCUMFERENCE - gap, 0.01) };
    offset += share * CIRCUMFERENCE;
    return segment;
  });
}

/** Dona de gastos por categoría (P-11); la leyenda lleva monto y porcentaje en texto. */
export function ExpenseDonut({ categories, total }) {
  const titleId = useId();
  const segments = total > 0 ? toSegments(categories, total) : [];
  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center gap-6">
      <h2 id={titleId} className="sr-only">
        Gastos por categoría
      </h2>
      <div className="relative w-full max-w-[260px]">
        <svg viewBox="0 0 120 120" aria-hidden="true" className="-rotate-90">
          <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-field" />
          {segments.map((segment) => (
            <circle
              key={segment.categoria ?? UNCATEGORIZED}
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeLinecap={segments.length > 1 ? 'round' : 'butt'}
              strokeDasharray={`${segment.length} ${CIRCUMFERENCE}`}
              strokeDashoffset={-segment.offset}
              className={segment.shade.stroke}
            />
          ))}
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl text-strong">Total</span>
          <span className="font-heading text-4xl text-ink">{formatPrice(total)}</span>
        </p>
      </div>
      {segments.length ? (
        <ul className="w-full max-w-[320px] space-y-2 text-sm">
          {segments.map((segment) => (
            <li key={segment.categoria ?? UNCATEGORIZED} className="grid grid-cols-[1fr_auto_3rem] items-center gap-4">
              <span className="flex items-center gap-3 text-strong">
                <span aria-hidden="true" className={`size-2.5 rounded-sm ${segment.shade.swatch}`} />
                {segment.categoria ?? UNCATEGORIZED}
              </span>
              <span className="text-right text-ink">{formatNumber(segment.monto)}</span>
              <span className="text-right text-ink">{Math.round(segment.share * 100)}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNotice>No hay gastos registrados en este período.</EmptyNotice>
      )}
    </section>
  );
}
