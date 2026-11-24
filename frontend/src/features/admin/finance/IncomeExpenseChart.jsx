import { currencySymbol, formatPrice } from '@/lib/money';
import { formatDayRange } from './financePeriods';
import { Panel } from './Panel';

const TICK_COUNT = 3;
const AXIS_LABEL_COUNT = 4;
const SERIES = [
  { key: 'ingresos', label: 'Ingresos', stroke: 'stroke-muted', text: 'text-muted' },
  { key: 'gastos', label: 'Gastos', stroke: 'stroke-ink', text: 'text-ink' },
];

/** Paso «redondo» del eje (1, 2, 2,5 o 5 por potencia de 10) para que las marcas se lean fácil. */
function niceStep(rawStep) {
  if (rawStep <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factor = [1, 2, 2.5, 5, 10].find((candidate) => rawStep / magnitude <= candidate);
  return factor * magnitude;
}

const tickLabel = (value) => (value >= 1000 ? `${value / 1000}k` : String(value));

function toPoints(serie, key, top) {
  const lastIndex = Math.max(serie.length - 1, 1);
  return serie.map((week, index) => [serie.length === 1 ? 50 : (index / lastIndex) * 100, 100 - (week[key] / top) * 100]);
}

/** Semanas que llevan etiqueta: las cuatro del wireframe (30 días) caben a 360 px; con más se reparten entre la primera y la última. */
function axisWeeks(serie) {
  const lastIndex = serie.length - 1;
  const indexes = serie.length <= AXIS_LABEL_COUNT
    ? serie.map((_, index) => index)
    : Array.from({ length: AXIS_LABEL_COUNT }, (_, slot) => Math.round((slot * lastIndex) / (AXIS_LABEL_COUNT - 1)));
  return indexes.map((index) => ({ week: serie[index], x: lastIndex ? (index / lastIndex) * 100 : 50 }));
}

const toPath = (points) => points.map(([x, y]) => `${x},${y}`).join(' ');

/** Gráfico de área de P-11; el SVG es decorativo y la tabla oculta da los mismos datos a lectores de pantalla. */
export function IncomeExpenseChart({ serie }) {
  const step = niceStep(Math.max(...serie.flatMap((week) => [week.ingresos, week.gastos]), 0) / TICK_COUNT);
  const top = step * TICK_COUNT;
  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, index) => index * step);
  const pointsByKey = Object.fromEntries(SERIES.map((series) => [series.key, toPoints(serie, series.key, top)]));
  const legend = (
    <ul className="mt-1.5 flex gap-[54px] text-[10px] xl:mr-[33px]">
      {SERIES.map((series) => (
        <li key={series.key} className={`flex items-center gap-1 ${series.text}`}>
          <span aria-hidden="true" className="size-2 rounded-full bg-current" />
          {series.label}
        </li>
      ))}
    </ul>
  );

  return (
    <Panel title="Evolución de ingresos y gastos" description={`Totales semanales · ${currencySymbol}`} actions={legend} className="min-h-[352px] pb-6">
      <div className="relative mt-9 mr-[5px] ml-10 h-[186px]">
        {ticks.map((tick) => (
          <span key={tick} className="absolute -left-10 translate-y-1/2 text-[10px] leading-none text-muted" style={{ bottom: `${(tick / top) * 100}%` }}>
            {tickLabel(tick)}
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id="finance-expense-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--color-ink)" stopOpacity="0.85" />
              <stop offset="1" stopColor="var(--color-ink)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <line key={tick} x1="0" x2="100" y1={100 - (tick / top) * 100} y2={100 - (tick / top) * 100} className="stroke-field" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={`0,100 ${toPath(pointsByKey.gastos)} 100,100`} fill="url(#finance-expense-fill)" />
          {SERIES.map((series) => {
            const points = pointsByKey[series.key];
            return (
              <g key={series.key} className={series.stroke} fill="none">
                <polyline points={toPath(points)} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                {/* Una línea de largo cero con remate redondo dibuja un punto que no se deforma al escalar. */}
                {points.map(([x, y]) => (
                  <line key={x} x1={x} x2={x} y1={y} y2={y} strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <ul aria-hidden="true" className="relative mt-[27px] -mr-[5.7px] ml-[26.5px] h-[1em] text-[10px] leading-none whitespace-nowrap text-muted">
        {axisWeeks(serie).map(({ week, x }) => (
          // Desplazar la etiqueta el mismo x % de su ancho reproduce justify-between y la deja bajo su punto.
          <li key={week.desde} className="absolute top-0" style={{ left: `${x}%`, transform: `translateX(-${x}%)` }}>
            {formatDayRange(week)}
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>Totales semanales</caption>
        <thead>
          <tr>
            <th scope="col">Semana</th>
            <th scope="col">Ingresos</th>
            <th scope="col">Gastos</th>
          </tr>
        </thead>
        <tbody>
          {serie.map((week) => (
            <tr key={week.desde}>
              <th scope="row">{formatDayRange(week)}</th>
              <td>{formatPrice(week.ingresos)}</td>
              <td>{formatPrice(week.gastos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
