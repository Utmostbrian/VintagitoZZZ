import { useId } from 'react';
import { formatCount, formatShare } from './format';

const SIZE = 200;
const RADIUS = 76.5;
const STROKE = 24;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Cada porcentaje va donde lo dibuja el wireframe 01 sobre la caja de 200 px de la dona.
const SEGMENTS = [
  {
    key: 'disponibles',
    label: 'Disponibles',
    color: 'var(--color-ink)',
    swatch: 'bg-ink',
    pill: 'top-[28.5px] left-[154px]',
  },
  {
    key: 'vendidas',
    label: 'Agotados',
    color: 'var(--color-chart-light)',
    swatch: 'bg-chart-light',
    pill: 'top-[47.5px] -left-[11px]',
  },
];

/** Arcos que empiezan arriba (12 en punto) y avanzan en sentido horario. */
function buildArcs(inventory) {
  let start = 0;
  return SEGMENTS.filter((segment) => inventory[segment.key] > 0).map((segment) => {
    const fraction = inventory[segment.key] / inventory.total;
    const arc = { ...segment, offset: -start * CIRCUMFERENCE, length: fraction * CIRCUMFERENCE };
    start += fraction;
    return arc;
  });
}

// El wireframe solo distingue en stock y agotadas: una reserva sigue en stock hasta que vence o se confirma la venta.
const withReservedInStock = ({ reservadas, ...counts }) => ({ ...counts, disponibles: counts.disponibles + reservadas });

/** «Distribución del inventario»: dona en SVG; la leyenda lleva las cifras como texto. */
export function InventoryDonut({ inventory: counts }) {
  const inventory = withReservedInStock(counts);
  const titleId = useId();
  const arcs = buildArcs(inventory);
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className="text-[0.95rem] font-medium text-strong">
        Distribución del inventario
      </h3>
      <p className="mt-1 text-xs text-strong/70 lg:mt-[7px]">{formatCount(inventory.total)} productos en total</p>
      <div className="relative mx-auto mt-6 size-[200px] lg:mt-[3px] lg:mr-0 lg:ml-[66px]">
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
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center lg:pb-2">
          <span className="text-xs text-strong/70">Disponibles</span>
          <span className="text-[2.25rem] leading-none lg:mt-0.5 font-semibold text-strong">{formatCount(inventory.disponibles)}</span>
        </div>
        {arcs.map((arc) => (
          <span
            key={arc.key}
            aria-hidden="true"
            className={`absolute flex h-6 w-[47px] ${arc.pill} items-center justify-center rounded-full border border-ink bg-paper text-sm text-strong`}
          >
            {formatShare(inventory[arc.key], inventory.total)}
          </span>
        ))}
      </div>
      <ul aria-label="Distribución del inventario" className="mt-6 space-y-3 lg:mt-[3px] lg:space-y-[13px] lg:pr-[18px]">
        {SEGMENTS.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-4 text-xs text-strong/70">
            <span className="flex items-center gap-3">
              <span aria-hidden="true" className={`size-2 rounded-xs ${segment.swatch}`} />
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
