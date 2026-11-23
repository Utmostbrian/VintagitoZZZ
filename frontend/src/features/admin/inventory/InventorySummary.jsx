import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';

const RADIUS = 110;
const STROKE = 36;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const percentOf = (count, total) => (total ? Math.round((count / total) * 100) : 0);

/** Series del anillo: disponibles en negro y agotados en gris; las reservadas solo si hay. */
function donutSeries({ disponibles, agotados, reservadas }) {
  const series = [
    { key: 'disponibles', label: 'Disponibles', count: disponibles, color: 'text-ink', swatch: 'bg-ink' },
    { key: 'agotados', label: 'Agotados', count: agotados, color: 'text-chart-secondary', swatch: 'bg-chart-secondary' },
  ];
  if (reservadas) {
    series.push({ key: 'reservadas', label: 'Reservadas', count: reservadas, color: 'text-chart-tertiary', swatch: 'bg-chart-tertiary' });
  }
  return series;
}

/** Largo y desplazamiento de cada arco: cada serie empieza donde termina la anterior. */
function donutArcs(series, total) {
  let start = 0;
  return series.map((item) => {
    const length = total ? (item.count / total) * CIRCUMFERENCE : 0;
    const arc = { ...item, length, start };
    start += length;
    return arc;
  });
}

function Donut({ series, total }) {
  return (
    <svg viewBox="0 0 300 300" className="size-full -rotate-90" aria-hidden="true">
      {donutArcs(series, total).map((arc) => (
        <circle
          key={arc.key}
          cx="150"
          cy="150"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
          strokeDashoffset={-arc.start}
          className={arc.color}
        />
      ))}
    </svg>
  );
}

const PILL_POSITIONS = ['top-[10%] right-0', 'top-[30%] left-0', 'bottom-[8%] left-[8%]'];

/** Resumen del inventario del wireframe P-10: anillo de disponibilidad, valor y totales (RF-16). */
export function InventorySummary({ summary }) {
  const series = donutSeries(summary);
  return (
    <section aria-label="Resumen del inventario" className="grid items-center gap-10 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-[360px]">
        <div className="relative mx-auto aspect-square w-full max-w-[300px]">
          <Donut series={series} total={summary.total} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-lg text-strong">Disponibles</p>
            <p className="font-heading text-[4rem] leading-none text-ink">{summary.disponibles}</p>
          </div>
          {series.map((item, index) => (
            <span
              key={item.key}
              aria-hidden="true"
              className={`absolute rounded-full border-2 border-ink bg-paper px-4 py-1 text-xl text-ink ${PILL_POSITIONS[index]}`}
            >
              {percentOf(item.count, summary.total)}%
            </span>
          ))}
        </div>
        <ul className="mt-8 space-y-3 px-6 text-sm">
          {series.map((item) => (
            <li key={item.key} className="grid grid-cols-[1fr_auto_4rem] items-center gap-4">
              <span className="flex items-center gap-4 text-strong">
                <span aria-hidden="true" className={`size-2.5 rounded-[2px] ${item.swatch}`} />
                {item.label}
              </span>
              <span>{item.count}</span>
              <span className="text-right">{percentOf(item.count, summary.total)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-10">
        <div className="flex items-center gap-6 rounded-(--radius-card) bg-paper px-8 py-6">
          <Icon name="coins" className="size-20 shrink-0 text-ink" />
          <div className="min-w-0">
            <p className="text-lg text-muted">Valor del inventario</p>
            <p className="font-heading text-[2.5rem] leading-tight break-words text-ink sm:text-[4rem]">
              {formatPrice(summary.valor_inventario)}
            </p>
          </div>
        </div>
        <dl aria-label="Totales" className="grid grid-cols-3 text-center">
          {[
            ['Total productos', summary.total],
            ['Disponibles', summary.disponibles],
            ['Agotados', summary.agotados],
          ].map(([label, value], index) => (
            <div key={label} className={`px-2 ${index ? 'border-l-2 border-ink' : ''}`}>
              <dt className="text-sm text-strong sm:text-base">{label}</dt>
              <dd className="font-heading text-[2.5rem] leading-tight text-ink sm:text-[3.5rem]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
