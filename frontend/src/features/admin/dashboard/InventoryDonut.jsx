import { useId } from 'react';
import { Donut } from '../Donut';
import { withReservedInStock } from '../stockCounts';
import { formatCount } from './format';

// Medidas de «01 · Inicio» sobre la caja de 200 px; cada porcentaje va donde lo dibuja el wireframe.
const INVENTORY_DONUT = {
  size: 200,
  rings: [
    { radius: 75, width: 25, stroke: 'stroke-ink', swatch: 'bg-ink' },
    { radius: 78, width: 18.5, stroke: 'stroke-chart-light', swatch: 'bg-chart-light' },
  ],
  boxClassName: 'mx-auto mt-6 size-[200px] lg:mt-[3px] lg:mr-0 lg:ml-[66px]',
  centerClassName: 'justify-center lg:pb-2',
  labelClassName: 'text-xs text-strong/70',
  valueClassName: 'text-[2.25rem] leading-none font-semibold text-strong lg:mt-0.5',
  pills: {
    className: 'h-6 w-[47px] rounded-full border border-ink bg-paper text-sm text-strong',
    positions: ['top-[28.5px] left-[154px]', 'top-[47.5px] -left-[11px]'],
  },
  legend: {
    label: 'Distribución del inventario',
    className: 'mt-6 space-y-3 lg:mt-[3px] lg:space-y-[13px] lg:pr-[18px]',
    itemClassName: 'grid grid-cols-[20px_1fr_auto] items-center text-xs text-strong/70',
    swatchClassName: 'size-2 rounded-xs',
    valueClassName: 'text-strong',
    values: (segment) => [`${formatCount(segment.value)} · ${segment.percent}`],
  },
};

/** «Distribución del inventario» de Inicio: disponibles (con las reservas) y agotados. */
export function InventoryDonut({ inventory: counts }) {
  const inventory = withReservedInStock(counts);
  const titleId = useId();
  const segments = [
    { key: 'disponibles', label: 'Disponibles', value: inventory.disponibles },
    { key: 'agotados', label: 'Agotados', value: inventory.vendidas },
  ];
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className="text-[0.95rem] font-medium text-strong">
        Distribución del inventario
      </h3>
      <p className="mt-1 text-xs text-strong/70 lg:mt-[7px]">{formatCount(inventory.total)} productos en total</p>
      <Donut
        design={INVENTORY_DONUT}
        segments={segments}
        total={inventory.total}
        center={{ label: 'Disponibles', value: formatCount(inventory.disponibles) }}
      />
    </section>
  );
}
