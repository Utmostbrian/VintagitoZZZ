import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatDayRange } from './financePeriods';
import { IncomeExpenseChart } from './IncomeExpenseChart';

const isoDay = (date) => date.toISOString().slice(0, 10);

const weeksFrom = (count) =>
  Array.from({ length: count }, (_, index) => ({
    desde: isoDay(new Date(Date.UTC(2026, 7, 26 + index * 7))),
    hasta: isoDay(new Date(Date.UTC(2026, 7, 26 + index * 7 + 6))),
    ingresos: 100 + index,
    gastos: 50 + index,
  }));

function axisLabels(serie) {
  const { container } = render(<IncomeExpenseChart serie={serie} />);
  return [...container.querySelectorAll('ul[aria-hidden="true"] li')];
}

describe('IncomeExpenseChart', () => {
  it('pone en el eje todas las semanas de un período de 30 días', () => {
    const serie = weeksFrom(4);
    expect(axisLabels(serie).map((label) => label.textContent)).toEqual(serie.map((week) => formatDayRange(week)));
  });

  it('con 90 días deja como máximo cuatro etiquetas, la primera y la última, alineadas con su semana', () => {
    const serie = weeksFrom(12);
    const labels = axisLabels(serie);
    expect(labels).toHaveLength(4);
    expect(labels[0]).toHaveTextContent(formatDayRange(serie[0]));
    expect(labels.at(-1)).toHaveTextContent(formatDayRange(serie[11]));
    labels.forEach((label) => {
      const index = serie.findIndex((week) => formatDayRange(week) === label.textContent);
      expect(label.style.left).toBe(`${(index / 11) * 100}%`);
    });
  });
});
