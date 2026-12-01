import { useId } from 'react';
import { currencyPluralName, currencySymbol, formatPrice } from '@/lib/money';
import { formatWeekAxis, formatWeekLong } from './format';

const HEIGHT = 244;
const GRID_STEPS = 4;
// El SVG escala con su contenedor: en teléfono se dibuja más angosto para que el texto siga legible.
const LAYOUTS = [
  { width: 728, className: 'hidden sm:block' },
  { width: 360, className: 'sm:hidden' },
];
const POINT_INSET = 5;
const PAW_MARKER = '/assets/mascot/pata.webp';
const PAW_SIZE = 32;
const PAW_TILT_DEG = 25;
// Separación horizontal mínima, en unidades del viewBox, para que dos rótulos de semana no se pisen.
const MIN_LABEL_GAP = 48;

/** Paso «redondo» (1, 2 o 5 × 10ⁿ) para que el eje muestre montos legibles. */
function niceStep(rawStep) {
  if (rawStep <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  return [1, 2, 5, 10].map((factor) => factor * magnitude).find((step) => step >= rawStep);
}

function buildGeometry(weeks, width) {
  const plot = { left: 64, right: width - 14, top: 24, bottom: HEIGHT - 28 };
  const firstX = plot.left + POINT_INSET;
  const lastX = plot.right - POINT_INSET;
  const step = niceStep(Math.max(...weeks.map((week) => week.monto)) / GRID_STEPS);
  const top = step * GRID_STEPS;
  const x = (index) => firstX + (weeks.length > 1 ? (index / (weeks.length - 1)) * (lastX - firstX) : 0);
  const y = (amount) => plot.bottom - (amount / top) * (plot.bottom - plot.top);
  const gap = weeks.length > 1 ? (lastX - firstX) / (weeks.length - 1) : MIN_LABEL_GAP;
  const labelStride = Math.ceil(MIN_LABEL_GAP / gap);
  const points = weeks.map((week, index) => ({
    ...week,
    x: x(index),
    y: y(week.monto),
    labeled: index % labelStride === 0,
  }));
  const ticks = Array.from({ length: GRID_STEPS + 1 }, (_, index) => ({ value: index * step, y: y(index * step) }));
  return { plot, points, ticks };
}

function ChartSvg({ weeks, width, className, formatValue }) {
  const gradientId = useId();
  const { plot, points, ticks } = buildGeometry(weeks, width);
  const line = points.map((point) => `${point.x},${point.y}`).join(' ');
  const area = `${points[0].x},${plot.bottom} ${line} ${points.at(-1).x},${plot.bottom}`;
  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} className={`mt-6 h-auto w-full ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-ink)" stopOpacity="0.6" />
          <stop offset="100%" stopColor="var(--color-ink)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((tick) => (
        <g key={tick.value}>
          <line x1={plot.left} x2={plot.right} y1={tick.y} y2={tick.y} stroke="var(--color-field)" />
          <text x={7} y={tick.y + 4} className="fill-strong/70 text-[11px]">
            {formatValue(tick.value)}
          </text>
        </g>
      ))}
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline points={line} fill="none" stroke="var(--color-ink)" strokeWidth="2" />
      {points.map((point) => (
        <g key={point.desde}>
          <image
            href={PAW_MARKER}
            x={point.x - PAW_SIZE / 2}
            y={point.y - PAW_SIZE / 2}
            width={PAW_SIZE}
            height={PAW_SIZE}
            transform={`rotate(${PAW_TILT_DEG} ${point.x} ${point.y})`}
          />
          {point.labeled && (
            <>
              <text x={point.x} y={point.y - 12} textAnchor="middle" className="fill-strong/70 text-[11px]">
                {formatValue(point.monto)}
              </text>
              <text x={point.x} y={HEIGHT - 4} textAnchor="middle" className="fill-strong/70 text-[11px]">
                {formatWeekAxis(point)}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/** Línea semanal en SVG (`weeks`: { desde, hasta, monto }) en los anchos de escritorio y teléfono; `formatValue` rotula eje y puntos. */
export function WeeklyLineChart({ weeks, formatValue = formatPrice }) {
  return LAYOUTS.map((layout) => <ChartSvg key={layout.width} weeks={weeks} formatValue={formatValue} {...layout} />);
}

function WeeklyTable({ weeks }) {
  return (
    <table className="sr-only">
      <caption>Ventas por semana del periodo</caption>
      <thead>
        <tr>
          <th scope="col">Semana</th>
          <th scope="col">Ventas</th>
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week.desde}>
            <th scope="row">{formatWeekLong(week)}</th>
            <td>{formatPrice(week.monto)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** «Actividad de la tienda»: ventas por semana en SVG propio; la tabla oculta da los mismos datos a lectores de pantalla. */
export function SalesChart({ weeks, total, periodLabel }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <div className="flex items-start justify-between gap-4 px-6">
        <div>
          <h3 id={titleId} className="text-[0.95rem] font-medium text-strong">
            Actividad de la tienda
          </h3>
          <p className="mt-1 text-xs text-strong/70 lg:mt-0">
            Ventas semanales durante {periodLabel} · En {currencyPluralName} ({currencySymbol})
          </p>
        </div>
        <p className="flex items-center text-xs text-strong lg:mt-[11px]">
          <img src={PAW_MARKER} alt="" width={PAW_SIZE} height={PAW_SIZE} className="size-8 rotate-[25deg]" />
          <span className="mt-1.5">Ventas</span>
        </p>
      </div>
      <WeeklyLineChart weeks={weeks} />
      <WeeklyTable weeks={weeks} />
      <p className="mt-4 px-6 text-xs text-strong/70 lg:mt-3">Ventas totales: {formatPrice(total)}</p>
    </section>
  );
}
