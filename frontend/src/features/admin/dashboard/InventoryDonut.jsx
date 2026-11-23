import { useId } from 'react';
import { formatCount, formatShare } from './format';

const SIZE = 200;
const RADIUS = 72;
const STROKE = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const SEGMENTS = [
  { key: 'disponibles', label: 'Disponibles', color: 'var(--color-ink)', swatch: 'bg-ink' },
  { key: 'reservadas', label: 'Reservadas', color: 'var(--color-chart-secondary)', swatch: 'bg-chart-secondary' },
  { key: 'vendidas', label: 'Agotados', color: 'var(--color-chart-tertiary)', swatch: 'bg-chart-tertiary' },
];

/** Arcos que empiezan arriba (12 en punto) y avanzan en sentido horario, con el punto medio para su etiqueta. */
function buildArcs(inventory) {
  let start = 0;
  return SEGMENTS.filter((segment) => inventory[segment.key] > 0).map((segment) => {
    const fraction = inventory[segment.key] / inventory.total;
    const middle = (start + fraction / 2) * 2 * Math.PI - Math.PI / 2;
    const arc = { ...segment, offset: -start * CIRCUMFERENCE, length: fraction * CIRCUMFERENCE, labelX: 50 + 50 * Math.cos(middle), labelY: 50 + 50 * Math.sin(middle) };
    start += fraction;
    return arc;
  });
}

/** «Distribución del inventario»: dona en SVG; la leyenda lleva las cifras como texto. */
export function InventoryDonut({ inventory }) {
  const titleId = useId();
  const arcs = buildArcs(inventory);
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className="text-[0.95rem] font-medium text-strong">
        Distribución del inventario
      </h3>
      <p className="mt-1 text-xs text-strong/70">{formatCount(inventory.total)} productos en total</p>
      <div className="relative mx-auto mt-6 size-[200px]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" aria-hidden="true">
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth={STROKE}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE}`}
              strokeDashoffset={arc.offset}
            />
          ))}
        </svg>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-strong/70">Disponibles</span>
          <span className="text-[2.25rem] leading-none font-semibold text-strong">{formatCount(inventory.disponibles)}</span>
        </div>
        {arcs.map((arc) => (
          <span
            key={arc.key}
            aria-hidden="true"
            style={{ left: `${arc.labelX}%`, top: `${arc.labelY}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink bg-paper px-2 py-0.5 text-xs text-strong"
          >
            {formatShare(inventory[arc.key], inventory.total)}
          </span>
        ))}
      </div>
      <ul aria-label="Distribución del inventario" className="mt-6 space-y-3">
        {SEGMENTS.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-4 text-xs text-strong/70">
            <span className="flex items-center gap-3">
              <span aria-hidden="true" className={`size-2.5 rounded-xs ${segment.swatch}`} />
              {segment.label}
            </span>
            <span className="text-strong">
              {formatCount(inventory[segment.key])} · {formatShare(inventory[segment.key], inventory.total)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
