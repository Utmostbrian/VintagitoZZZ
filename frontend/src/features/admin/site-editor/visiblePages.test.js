import { describe, expect, it } from 'vitest';
import { visiblePages } from './visiblePages';

describe('visiblePages', () => {
  it('muestra las tres primeras, «…» y la última, como el wireframe', () => {
    expect(visiblePages(1, 9)).toEqual([1, 2, 3, '…', 9]);
  });

  it('suma la página actual con «…» a cada lado cuando queda lejos de ambos extremos', () => {
    expect(visiblePages(5, 9)).toEqual([1, 2, 3, '…', 5, '…', 9]);
  });

  it('no repite ni inventa páginas cuando hay pocas', () => {
    expect(visiblePages(2, 2)).toEqual([1, 2]);
    expect(visiblePages(1, 1)).toEqual([1]);
    expect(visiblePages(4, 4)).toEqual([1, 2, 3, 4]);
  });
});
