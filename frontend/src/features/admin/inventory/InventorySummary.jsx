import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';

const RADIUS = 130;
const STROKE = 40;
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

// Desde lg, cada bloque va donde lo dibuja el wireframe P-10, como fracción de los 1152 px del contenido.
const PILL_POSITIONS = ['top-[10%] right-0 lg:top-[27px] lg:left-[238px] lg:right-auto', 'top-[30%] left-0 lg:top-[78px] lg:-left-[47px]', 'bottom-[8%] left-[8%]'];
const TOTALS_COLUMNS = 'grid-cols-3 lg:grid-cols-[179fr_149fr_136fr]';

/** Resumen del inventario del wireframe P-10: anillo de disponibilidad, valor y totales (RF-16). */
export function InventorySummary({ summary }) {
  const series = donutSeries(summary);
  return (
    <section aria-label="Resumen del inventario" className="relative grid items-center gap-10 lg:block lg:h-[429px]">
      <div className="mx-auto w-full max-w-[360px] lg:contents">
        <div className="relative mx-auto aspect-square w-full max-w-[282px] lg:absolute lg:top-[17px] lg:left-[calc(129/1152*100%)] lg:w-[282px]">
          <Donut series={series} total={summary.total} />
          <div className="absolute inset-0 flex flex-col items-center justify-center lg:justify-start lg:pt-[93px]">
            <p className="font-medium text-strong">Disponibles</p>
            <p className="text-[4rem] leading-none font-semibold text-ink lg:leading-[58px]">{summary.disponibles}</p>
          </div>
          {series.map((item, index) => (
            <span
              key={item.key}
              aria-hidden="true"
              className={`absolute flex h-10 w-[78px] items-center justify-center rounded-[15.5px] border border-ink bg-paper text-xl text-ink ${PILL_POSITIONS[index]}`}
            >
              {percentOf(item.count, summary.total)}%
            </span>
          ))}
        </div>
        <ul className="mt-8 space-y-[11px] px-6 text-xs lg:absolute lg:top-[330px] lg:space-y-[13px] lg:left-[calc(111/1152*100%)] lg:mt-0 lg:w-[calc(327/1152*100%)] lg:px-0">
          {series.map((item) => (
            <li key={item.key} className="grid grid-cols-[1fr_auto_4rem] items-center gap-4 lg:grid-cols-[214fr_90fr_auto] lg:gap-0">
              <span className="flex items-center gap-[17px] text-strong">
                <span aria-hidden="true" className={`size-2.5 rounded-[2px] ${item.swatch}`} />
                {item.label}
              </span>
              <span className="text-strong">{item.count}</span>
              <span className="text-right text-strong lg:text-left">{percentOf(item.count, summary.total)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-6 rounded-[20px] bg-paper px-8 py-6 lg:absolute lg:top-[18px] lg:left-[calc(625/1152*100%)] lg:h-[132px] lg:w-[calc(433/1152*100%)] lg:items-start lg:gap-0 lg:py-0 lg:pr-0 lg:pl-[33px]">
        <Icon name="coins-summary" className="size-20 shrink-0 text-ink lg:mt-[25px] lg:h-[86px] lg:w-[81px]" />
        <div className="min-w-0 lg:mt-[24.5px] lg:ml-9">
          <p className="text-[16.5px] leading-none text-muted">Valor del inventario</p>
          <p className="text-[2.5rem] leading-tight font-semibold break-words text-ink sm:text-[4rem] lg:mt-[12.5px] lg:text-[65px] lg:leading-none">{formatPrice(summary.valor_inventario)}</p>
        </div>
      </div>
      <dl aria-label="Totales" className={`grid text-center lg:absolute lg:top-[185px] lg:left-[calc(590/1152*100%)] lg:w-[calc(464/1152*100%)] ${TOTALS_COLUMNS}`}>
        {[
          ['Total productos', summary.total],
          ['Disponibles', summary.disponibles],
          ['Agotados', summary.agotados],
        ].map(([label, value], index) => (
          <div key={label} className={`px-2 lg:h-[91px] ${index ? 'border-l-[1.2px] border-ink' : ''}`}>
            <dt className="text-sm text-strong lg:pt-[5px] lg:text-[14.5px]">{label}</dt>
            <dd className="text-[2.5rem] leading-tight font-semibold text-ink sm:text-[3.6rem] lg:mt-[7.5px] lg:leading-none">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
