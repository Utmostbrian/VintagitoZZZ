import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Donut } from './Donut';

const DESIGN = {
  size: 200,
  rings: [
    { radius: 76.5, width: 24, stroke: 'stroke-ink', swatch: 'bg-ink' },
    { radius: 78, width: 18.5, stroke: 'stroke-chart-light', swatch: 'bg-chart-light' },
  ],
  boxClassName: 'size-[200px]',
  centerClassName: 'justify-center',
  labelClassName: 'text-xs',
  valueClassName: 'text-[2.25rem]',
  pills: { className: 'h-6 w-[47px]', positions: ['top-[28.5px]', 'top-[47.5px]'] },
  legend: {
    className: 'space-y-3',
    itemClassName: 'grid',
    swatchClassName: 'size-2',
    nameClassName: 'text-strong',
    values: (segment) => [`${segment.value} · ${segment.percent}`],
  },
};

const SEGMENTS = [
  { key: 'available', label: 'Disponibles', value: 36 },
  { key: 'sold-out', label: 'Agotados', value: 14 },
];

const renderDonut = (props = {}) =>
  render(<Donut design={DESIGN} segments={SEGMENTS} total={50} center={{ label: 'Disponibles', value: '36' }} {...props} />);

const arcsOf = (container) => [...container.querySelectorAll('svg circle')];

describe('Donut', () => {
  it('dibuja cada tramo en su anillo, con remate redondo, y el primero encima de los demás', () => {
    const { container } = renderDonut();
    const arcs = arcsOf(container);
    expect(arcs.map((arc) => arc.dataset.segment)).toEqual(['sold-out', 'available']);
    expect(arcs.map((arc) => [arc.getAttribute('r'), arc.getAttribute('stroke-width')])).toEqual([
      ['78', '18.5'],
      ['76.5', '24'],
    ]);
    arcs.forEach((arc) => expect(arc).toHaveAttribute('stroke-linecap', 'round'));
    expect(arcs[1]).toHaveClass('stroke-ink');
  });

  it('empieza en las 12 y cada tramo sigue donde termina el anterior', () => {
    const { container } = renderDonut();
    const [soldOut, available] = arcsOf(container);
    const availableCircumference = 2 * Math.PI * 76.5;
    const soldOutCircumference = 2 * Math.PI * 78;
    expect(Number(available.getAttribute('stroke-dashoffset'))).toBeCloseTo(0);
    expect(parseFloat(available.getAttribute('stroke-dasharray'))).toBeCloseTo(0.72 * availableCircumference);
    expect(Number(soldOut.getAttribute('stroke-dashoffset'))).toBeCloseTo(-0.72 * soldOutCircumference);
    expect(parseFloat(soldOut.getAttribute('stroke-dasharray'))).toBeCloseTo(0.28 * soldOutCircumference);
  });

  it('muestra la etiqueta y la cifra del centro como texto', () => {
    renderDonut();
    const center = screen.getByText('36', { selector: 'span' }).closest('p');
    expect(center).toHaveTextContent(/^Disponibles36$/);
    expect(center.parentElement).toHaveClass('size-[200px]');
    expect(center.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('la leyenda lleva cada tramo en orden con su porcentaje redondeado, y las píldoras quedan fuera del árbol accesible', () => {
    renderDonut();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Disponibles36 · 72%', 'Agotados14 · 28%']);
    expect(items[0].querySelector('[data-legend-name]')).toHaveClass('text-strong');
    const pills = screen.getAllByText(/^\d+%$/);
    expect(pills.map((pill) => pill.textContent)).toEqual(['72%', '28%']);
    pills.forEach((pill) => expect(pill).toHaveAttribute('aria-hidden', 'true'));
  });

  it('un tramo en cero no dibuja arco ni píldora pero sigue en la leyenda', () => {
    const { container } = renderDonut({ segments: [SEGMENTS[0], { ...SEGMENTS[1], value: 0 }], total: 36 });
    expect(arcsOf(container).map((arc) => arc.dataset.segment)).toEqual(['available']);
    expect(screen.queryAllByText(/^\d+%$/).map((pill) => pill.textContent)).toEqual(['100%']);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('la píldora de cada tramo conserva su posición aunque un tramo anterior esté en cero', () => {
    renderDonut({ segments: [{ ...SEGMENTS[0], value: 0 }, SEGMENTS[1]], total: 14 });
    const [pill] = screen.getAllByText(/^\d+%$/);
    expect(pill).toHaveTextContent('100%');
    expect(pill).toHaveClass('top-[47.5px]');
    expect(pill).not.toHaveClass('top-[28.5px]');
  });

  it('con total cero no dibuja arcos y los porcentajes quedan en 0%', () => {
    const { container } = renderDonut({ segments: SEGMENTS.map((segment) => ({ ...segment, value: 0 })), total: 0 });
    expect(arcsOf(container)).toHaveLength(0);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Disponibles0 · 0%', 'Agotados0 · 0%']);
  });

  it('sin tramos no dibuja la leyenda', () => {
    renderDonut({ segments: [], total: 0 });
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('con más tramos que anillos repite los anillos en orden', () => {
    const { container } = renderDonut({ segments: [...SEGMENTS, { key: 'third', label: 'Otro', value: 10 }], total: 60 });
    const third = arcsOf(container).find((arc) => arc.dataset.segment === 'third');
    expect(third).toHaveAttribute('r', '76.5');
  });
});
