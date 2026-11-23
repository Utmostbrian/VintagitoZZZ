import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { EmptyNotice } from './Panel';
import { formatNumber } from './reportFormat';

const UNCATEGORIZED = 'Sin categoría';
const CENTER = 128;
// Cada anillo tiene su radio y grosor en el wireframe; con más de tres categorías se repiten en orden.
const RINGS = [
  { radius: 111.4, width: 32, stroke: 'stroke-ink', swatch: 'bg-ink' },
  { radius: 109.4, width: 26, stroke: 'stroke-chart-secondary', swatch: 'bg-chart-secondary' },
  { radius: 113.4, width: 18, stroke: 'stroke-chart-light', swatch: 'bg-chart-tertiary' },
];

/** Arcos desde las 12 en sentido horario, de mayor a menor, sin separación entre tramos. */
function toSegments(categories, total) {
  let start = 0;
  return categories.map((category, index) => {
    const share = category.monto / total;
    const ring = RINGS[index % RINGS.length];
    const circumference = 2 * Math.PI * ring.radius;
    const segment = { ...category, name: category.categoria ?? UNCATEGORIZED, share, ring, circumference, start: start * circumference, length: share * circumference };
    start += share;
    return segment;
  });
}

/** Dona de gastos por categoría (P-11); la leyenda lleva monto y porcentaje en texto. */
export function ExpenseDonut({ categories, total }) {
  const titleId = useId();
  const segments = total > 0 ? toSegments(categories, total) : [];
  // La categoría mayor se dibuja al final para que su remate redondo quede encima, como en el wireframe.
  const drawOrder = [...segments].reverse();
  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center">
      <h2 id={titleId} className="sr-only">
        Gastos por categoría
      </h2>
      <div className="relative mt-[2.4px] size-64">
        <svg viewBox="0 0 256 256" aria-hidden="true" className="-rotate-90 overflow-visible">
          {drawOrder.map((segment) => (
            <circle
              key={segment.name}
              data-category={segment.name}
              cx={CENTER}
              cy={CENTER}
              r={segment.ring.radius}
              fill="none"
              strokeWidth={segment.ring.width}
              strokeLinecap="round"
              strokeDasharray={`${segment.length} ${segment.circumference}`}
              strokeDashoffset={-segment.start}
              className={segment.ring.stroke}
            />
          ))}
        </svg>
        <p className="absolute inset-0 flex flex-col pb-[26px] items-center justify-center text-center">
          <span className="text-xl font-medium text-strong">Total</span>
          <span className="font-heading text-[42px] leading-none text-ink">{formatPrice(total)}</span>
        </p>
      </div>
      {segments.length ? (
        <ul className="mt-[17.5px] grid w-full grid-cols-[9px_minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-[17px] px-[33px] text-xs leading-none text-ink xl:grid-cols-[9px_153px_66px_auto]">
          {segments.map((segment) => (
            <li key={segment.name} className="col-span-4 grid grid-cols-subgrid items-start">
              <span aria-hidden="true" className={`mt-px size-[9px] rounded-[2px] ${segment.ring.swatch}`} />
              <span data-legend-name className="font-medium text-strong">
                {segment.name}
              </span>
              <span>{formatNumber(segment.monto)}</span>
              <span>{Math.round(segment.share * 100)}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNotice>No hay gastos registrados en este período.</EmptyNotice>
      )}
    </section>
  );
}
