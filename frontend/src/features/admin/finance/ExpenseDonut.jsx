import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { Donut } from '../Donut';
import { EmptyNotice } from './Panel';
import { formatNumber } from './reportFormat';

const UNCATEGORIZED = 'Sin categoría';

// Medidas de «05 · Finanzas» sobre la caja de 256 px: cada anillo tiene su radio y grosor en el wireframe.
const EXPENSE_DONUT = {
  size: 256,
  rings: [
    { radius: 111.4, width: 32, stroke: 'stroke-ink', swatch: 'bg-ink' },
    { radius: 111, width: 25.5, stroke: 'stroke-chart-secondary', swatch: 'bg-chart-secondary' },
    { radius: 113.4, width: 18, stroke: 'stroke-chart-light', swatch: 'bg-chart-tertiary' },
  ],
  boxClassName: 'mt-[2.4px] size-64',
  centerClassName: 'justify-center pb-[26px]',
  labelClassName: 'text-xl font-medium text-strong',
  valueClassName: 'font-heading text-[42px] leading-none text-ink',
  legend: {
    className:
      'mt-[18.5px] grid w-full grid-cols-[9px_minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-[17px] px-[33px] text-xs leading-none text-ink xl:grid-cols-[9px_153fr_66fr_auto]',
    itemClassName: 'col-span-4 grid grid-cols-subgrid items-start',
    swatchClassName: 'size-[9px] rounded-[2px]',
    nameClassName: 'font-medium text-strong',
    values: (segment) => [formatNumber(segment.value), segment.percent],
  },
};

function toSegment(category) {
  const name = category.categoria ?? UNCATEGORIZED;
  return { key: name, label: name, value: category.monto };
}

/** Dona de gastos por categoría (P-11): de mayor a menor, como las entrega el API. */
export function ExpenseDonut({ categories, total }) {
  const titleId = useId();
  const segments = total > 0 ? categories.map(toSegment) : [];
  return (
    <section aria-labelledby={titleId} className="flex flex-col items-center">
      <h2 id={titleId} className="sr-only">
        Gastos por categoría
      </h2>
      <Donut design={EXPENSE_DONUT} segments={segments} total={total} center={{ label: 'Total', value: formatPrice(total) }} />
      {segments.length === 0 && <EmptyNotice>No hay gastos registrados en este período.</EmptyNotice>}
    </section>
  );
}
