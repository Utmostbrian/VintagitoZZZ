import { describe, expect, it } from 'vitest';
import { formatChange, formatDayRange, formatMonth, lastDaysRange, monthThirds, previousMonth, recentMonths } from './financePeriods';

const TODAY = new Date(2026, 10, 22, 12);

describe('períodos de Finanzas', () => {
  it('calcula los últimos N días incluyendo hoy', () => {
    expect(lastDaysRange(30, TODAY)).toEqual({ desde: '2026-10-24', hasta: '2026-11-22' });
    expect(lastDaysRange(7, TODAY)).toEqual({ desde: '2026-11-16', hasta: '2026-11-22' });
  });

  it('divide el mes en los tramos 1–10, 11–20 y 21–fin', () => {
    expect(monthThirds('2026-10')).toEqual([
      { desde: '2026-10-01', hasta: '2026-10-10' },
      { desde: '2026-10-11', hasta: '2026-10-20' },
      { desde: '2026-10-21', hasta: '2026-10-31' },
    ]);
    expect(monthThirds('2027-02').at(-1)).toEqual({ desde: '2027-02-21', hasta: '2027-02-28' });
  });

  it('lista los meses recientes y el último mes cerrado', () => {
    expect(recentMonths(3, TODAY)).toEqual(['2026-11', '2026-10', '2026-09']);
    expect(previousMonth(new Date(2027, 0, 5))).toBe('2026-12');
  });

  it('expresa la variación contra el período anterior', () => {
    expect(formatChange(1120, 896)).toBe('+25% vs. período anterior');
    expect(formatChange(80, 100)).toBe('-20% vs. período anterior');
    expect(formatChange(50, 0)).toBe('Sin datos del período anterior');
  });

  it('mantiene el sentido de la variación cuando el período anterior fue negativo', () => {
    expect(formatChange(-50, -100)).toBe('+50% vs. período anterior');
    expect(formatChange(100, -100)).toBe('+200% vs. período anterior');
    expect(formatChange(-150, -100)).toBe('-50% vs. período anterior');
  });

  it('rotula semanas, tramos y meses como en el wireframe', () => {
    expect(formatDayRange({ desde: '2026-10-01', hasta: '2026-10-07' })).toBe('01–07 oct');
    expect(formatDayRange({ desde: '2026-10-21', hasta: '2026-10-31' }, { withYear: true })).toBe('21–31 oct 2026');
    expect(formatMonth('2026-10')).toBe('Octubre 2026');
  });

  it('nombra ambos meses cuando la semana cruza de mes', () => {
    expect(formatDayRange({ desde: '2026-10-31', hasta: '2026-11-06' })).toBe('31 oct–06 nov');
  });
});
