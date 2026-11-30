import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpiStrip } from './KpiStrip';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 9, 5);

const weeksWith = (amounts) =>
  amounts.map((monto, index) => ({
    desde: new Date(START + index * WEEK_MS).toISOString(),
    hasta: new Date(START + (index + 1) * WEEK_MS).toISOString(),
    monto,
  }));

const kpisWith = (weeks) => {
  const total = weeks.reduce((sum, week) => sum + week.monto, 0);
  const best = weeks.reduce((current, week) => (week.monto > current.monto ? week : current));
  return {
    ventas_totales: { valor: total },
    promedio_periodo: { valor: total / weeks.length, cantidad: weeks.length },
    mejor_periodo: {
      valor: best.monto,
      desde: best.desde,
      hasta: best.hasta,
      porcentaje: total ? Math.round((best.monto / total) * 1000) / 10 : 0,
    },
  };
};

describe('KpiStrip', () => {
  it('el mejor período es la semana con más ventas aunque no sea la primera', () => {
    render(<KpiStrip kpis={kpisWith(weeksWith([100, 300, 0]))} periodLabel="los últimos 21 días" />);
    const best = within(screen.getByRole('group', { name: 'Mejor período' }));

    expect(best.getByText('Bs 300')).toBeInTheDocument();
    expect(best.getByText(/· 75\s?% del total$/)).toBeInTheDocument();
  });

  it('un período sin ventas muestra 0 % del total, nunca NaN', () => {
    render(<KpiStrip kpis={kpisWith(weeksWith([0, 0, 0]))} periodLabel="los últimos 21 días" />);
    const best = screen.getByRole('group', { name: 'Mejor período' });

    expect(within(best).getByText(/· 0\s?% del total$/)).toBeInTheDocument();
    expect(best).not.toHaveTextContent('NaN');
  });

  it('reproduce los divisores y la tipografía del wireframe 01 · Inicio', () => {
    render(<KpiStrip kpis={kpisWith(weeksWith([100, 300, 0]))} periodLabel="los últimos 21 días" />);
    const groups = screen.getAllByRole('group');
    groups.forEach((group) => {
      const [label, value, note] = group.children;
      expect(group).toHaveClass('lg:h-[111px]', 'lg:pt-[13px]', 'lg:border-l', 'lg:border-ink');
      expect(label).toHaveClass('text-[13px]', 'leading-none', 'font-medium', 'uppercase', 'text-ink');
      expect(value).toHaveClass('mt-[15px]', 'text-[29px]', 'leading-none', 'font-semibold', 'text-strong', 'group-first:text-ink');
      expect(note).toHaveClass('mt-[17.5px]', 'text-[11.2px]', 'leading-none', 'text-strong/70');
    });
    expect(groups[1]).toHaveClass('lg:pr-[34.6px]');
  });
});
