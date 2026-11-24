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

describe('KpiStrip', () => {
  it('el mejor período es la semana con más ventas aunque no sea la primera', () => {
    render(<KpiStrip weeks={weeksWith([100, 300, 0])} total={400} periodLabel="los últimos 21 días" />);
    const best = within(screen.getByRole('group', { name: 'Mejor período' }));

    expect(best.getByText('Bs 300')).toBeInTheDocument();
    expect(best.getByText(/· 75\s?% del total$/)).toBeInTheDocument();
  });

  it('un período sin ventas muestra 0 % del total, nunca NaN', () => {
    render(<KpiStrip weeks={weeksWith([0, 0, 0])} total={0} periodLabel="los últimos 21 días" />);
    const best = screen.getByRole('group', { name: 'Mejor período' });

    expect(within(best).getByText(/· 0\s?% del total$/)).toBeInTheDocument();
    expect(best).not.toHaveTextContent('NaN');
  });
});
