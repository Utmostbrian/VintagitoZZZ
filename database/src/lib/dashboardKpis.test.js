import { describe, expect, it } from 'vitest';
import { salesKpis } from './dashboardKpis';

const week = (desde, monto) => ({ desde, hasta: `${desde}-fin`, monto });

describe('salesKpis (RF-27)', () => {
  it('calcula total, promedio por semana y la mejor semana con su porcentaje', () => {
    expect(salesKpis([week('s1', 100), week('s2', 300), week('s3', 0)])).toEqual({
      ventas_totales: { valor: 400 },
      promedio_periodo: { valor: 400 / 3, cantidad: 3 },
      mejor_periodo: { valor: 300, desde: 's2', hasta: 's2-fin', porcentaje: 75 },
    });
  });

  it('sin ventas deja la primera semana como mejor y 0 % del total', () => {
    expect(salesKpis([week('s1', 0), week('s2', 0)]).mejor_periodo).toEqual({
      valor: 0, desde: 's1', hasta: 's1-fin', porcentaje: 0,
    });
  });
});
