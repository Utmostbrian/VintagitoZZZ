import { Icon } from '@/components/ui/Icon';
import { formatPrice } from '@/lib/money';
import { Donut } from '../Donut';
import { withReservedInStock } from '../stockCounts';

// Medidas de «04 · Inventario» sobre la caja de 282 px; desde lg cada bloque va donde lo dibuja el wireframe P-10,
// como fracción de los 1152 px del contenido.
const SUMMARY_DONUT = {
  size: 282,
  rings: [
    { radius: 122.2, width: 37.6, stroke: 'stroke-ink', swatch: 'bg-ink' },
    { radius: 126.3, width: 28.3, stroke: 'stroke-chart-secondary', swatch: 'bg-chart-secondary' },
  ],
  boxClassName: 'mx-auto aspect-square w-full max-w-[282px] lg:absolute lg:top-[17px] lg:left-[calc(129/1152*100%)] lg:w-[282px]',
  centerClassName: 'justify-center lg:justify-start lg:pt-[93px]',
  labelClassName: 'font-medium text-strong',
  valueClassName: 'text-[4rem] leading-none font-semibold text-ink lg:leading-[58px]',
  pills: {
    className: 'h-10 w-[78px] rounded-[15.5px] border border-ink bg-paper text-xl text-ink',
    positions: ['top-[10%] right-0 lg:top-[27px] lg:left-[238px] lg:right-auto', 'top-[30%] left-0 lg:top-[78px] lg:-left-[47px]'],
  },
  legend: {
    className:
      'mt-8 space-y-[11px] px-6 text-xs lg:absolute lg:top-[330px] lg:space-y-[13px] lg:left-[calc(111/1152*100%)] lg:mt-0 lg:w-[calc(327/1152*100%)] lg:px-0',
    itemClassName: 'grid grid-cols-[10px_1fr_auto_4rem] items-center gap-x-[17px] text-strong lg:grid-cols-[27px_187fr_90fr_auto] lg:gap-x-0',
    swatchClassName: 'size-2.5 rounded-[2px]',
    valueClassName: 'last:text-right lg:last:text-left',
    values: (segment) => [segment.value, segment.percent],
  },
};
const TOTALS_COLUMNS = 'grid-cols-3 lg:grid-cols-[179fr_149fr_136fr]';

/** Resumen del inventario del wireframe P-10: anillo de disponibilidad, valor y totales (RF-16). */
export function InventorySummary({ summary: counts }) {
  const summary = withReservedInStock(counts);
  return (
    <section aria-label="Resumen del inventario" className="relative grid grid-cols-1 items-center gap-10 lg:block lg:h-[429px]">
      <div className="mx-auto w-full max-w-[360px] lg:contents">
        <Donut
          design={SUMMARY_DONUT}
          segments={[
            { key: 'disponibles', label: 'Disponibles', value: summary.disponibles },
            { key: 'agotados', label: 'Agotados', value: summary.agotados },
          ]}
          total={summary.total}
          center={{ label: 'Disponibles', value: summary.disponibles }}
        />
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
