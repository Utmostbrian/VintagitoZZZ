import { describe, expect, it } from 'vitest';
import { carouselSlots, isParked } from './carouselSlots';

describe('carouselSlots', () => {
  it('reparte las prendas alrededor de la activa, dando la vuelta en los extremos', () => {
    expect(carouselSlots(6, 0)).toEqual([
      { index: 4, offset: -2 },
      { index: 5, offset: -1 },
      { index: 0, offset: 0 },
      { index: 1, offset: 1 },
      { index: 2, offset: 2 },
      { index: 3, offset: 3 },
    ]);
  });

  it('estaciona ocultas las prendas a más de dos lugares de la activa', () => {
    const parked = carouselSlots(8, 7).filter(({ offset }) => isParked(offset));
    expect(parked).toEqual([
      { index: 4, offset: -3 },
      { index: 2, offset: 3 },
      { index: 3, offset: 4 },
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
