import { describe, expect, it } from 'vitest';
import { carouselSlots } from './carouselSlots';

describe('carouselSlots', () => {
  it('reparte cinco prendas alrededor de la activa, dando la vuelta en los extremos', () => {
    expect(carouselSlots(6, 0)).toEqual([
      { index: 4, offset: -2 },
      { index: 5, offset: -1 },
      { index: 0, offset: 0 },
      { index: 1, offset: 1 },
      { index: 2, offset: 2 },
    ]);
  });

  it('no repite una prenda cuando hay menos de cinco', () => {
    expect(carouselSlots(2, 1)).toEqual([
      { index: 1, offset: 0 },
      { index: 0, offset: 1 },
    ]);
    expect(carouselSlots(1, 0)).toEqual([{ index: 0, offset: 0 }]);
    expect(carouselSlots(0, 0)).toEqual([]);
  });
});
