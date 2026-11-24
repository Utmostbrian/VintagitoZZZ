import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SalesChart } from './SalesChart';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 7, 24);

const weeksOf = (count) =>
  Array.from({ length: count }, (_, index) => ({
    desde: new Date(START + index * WEEK_MS).toISOString(),
    hasta: new Date(START + (index + 1) * WEEK_MS).toISOString(),
    monto: 200 + index * 10,
  }));

// Cada semana rotulada dibuja dos textos (monto y eje); el resto son las marcas del eje Y, una por línea.
const pointLabelCount = (svg) => svg.querySelectorAll('text').length - svg.querySelectorAll('line').length;

describe('SalesChart', () => {
  it('a 360 px rotula solo las semanas que caben sin pisarse en un periodo de 90 días', () => {
    const { container } = render(<SalesChart weeks={weeksOf(13)} total={0} />);
    const [desktop, phone] = container.querySelectorAll('svg');

    expect(pointLabelCount(desktop)).toBe(26);
    expect(pointLabelCount(phone)).toBe(10);
    expect(phone.querySelectorAll('image[href="/assets/mascot/pata.webp"]')).toHaveLength(13);
    expect(phone.querySelectorAll('circle')).toHaveLength(0);
  });

  it('a 360 px rotula todas las semanas de un periodo de 30 días', () => {
    const { container } = render(<SalesChart weeks={weeksOf(5)} total={0} />);
    const phone = container.querySelectorAll('svg')[1];

    expect(pointLabelCount(phone)).toBe(10);
  });

  it('marca la leyenda «Ventas» con la huella del wireframe', () => {
    const { container } = render(<SalesChart weeks={weeksOf(5)} total={0} />);
    const legend = container.querySelector('img[src="/assets/mascot/pata.webp"]');

    expect(legend).toHaveAttribute('alt', '');
    expect(legend.parentElement).toHaveTextContent('Ventas');
  });

  it('el subtítulo dice el periodo y la moneda configurada (wireframe 01)', () => {
    const { getByText } = render(<SalesChart weeks={weeksOf(13)} total={0} periodLabel="los últimos 90 días" />);

    expect(getByText('Ventas semanales durante los últimos 90 días · En bolivianos (Bs)')).toBeInTheDocument();
  });
});
