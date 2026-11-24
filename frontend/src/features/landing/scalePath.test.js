import { describe, expect, it } from 'vitest';
import { scalePath } from './scalePath';

describe('scalePath', () => {
  it('escala x e y por separado en pares, H y V, con decimales y negativos', () => {
    expect(scalePath('path("M0 17C0 6.87 8.81 -1.01 18.87 0.1L250 25V354H10Z")', 2, 0.5)).toBe(
      'path("M 0 8.5 C 0 3.435 17.62 -0.505 37.74 0.05 L 500 12.5 V 177 H 20 Z")',
    );
  });

  it('lee la forma serializada por el navegador, con espacios entre comandos', () => {
    expect(scalePath('path("M 0 10 L 4 10 Z")', 0.5, 2)).toBe('path("M 0 20 L 2 20 Z")');
  });
});
