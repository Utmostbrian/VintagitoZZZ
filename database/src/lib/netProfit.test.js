import { describe, expect, it } from 'vitest';
import { netProfit } from './netProfit';

describe('netProfit (ganancia neta por prenda)', () => {
  it('resta el precio de compra al precio de venta', () => {
    expect(netProfit(120, 45)).toBe(75);
    expect(netProfit(30, 40)).toBe(-10);
  });

  it('un costo de 0 cuenta como costo cargado', () => {
    expect(netProfit(80, 0)).toBe(80);
  });

  it.each([null, undefined])('sin precio de compra (%s) no inventa ganancia: devuelve null', (cost) => {
    expect(netProfit(80, cost)).toBeNull();
  });
});
