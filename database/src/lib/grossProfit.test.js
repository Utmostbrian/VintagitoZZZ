import { describe, expect, it } from 'vitest';
import { grossProfit } from './grossProfit';

describe('grossProfit (ganancia bruta por prenda)', () => {
  it('resta el precio de compra al precio de venta', () => {
    expect(grossProfit(120, 45)).toBe(75);
    expect(grossProfit(30, 40)).toBe(-10);
  });

  it('un costo de 0 cuenta como costo cargado', () => {
    expect(grossProfit(80, 0)).toBe(80);
  });

  it.each([null, undefined])('sin precio de compra (%s) no inventa ganancia: devuelve null', (cost) => {
    expect(grossProfit(80, cost)).toBeNull();
  });
});
