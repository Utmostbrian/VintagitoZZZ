import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useFilters } from './useFilters';

const renderAt = (url) =>
  renderHook(() => useFilters(), { wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter> });

describe('useFilters', () => {
  it('lee los filtros de la URL y deja fuera la ficha abierta', () => {
    const { result } = renderAt('/catalogo?tipo=camisetas,shorts&estilo=vintage&q=nike&prenda=prd-1');
    expect(result.current.query).toEqual({ tipo: ['camisetas', 'shorts'], estilo: ['vintage'], q: 'nike' });
  });

  // Cambio 7: el catálogo solo dibuja Categorías, estilos y el buscador; un filtro sin control no se podría ver ni quitar.
  it('ignora los filtros que ningún control del wireframe muestra', () => {
    const { result } = renderAt('/catalogo?talla=M&precio_min=10&precio_max=80&estado=reservada&coleccion=verano&tipo=shorts');
    expect(result.current.query).toEqual({ tipo: ['shorts'] });
  });

  it('suma y quita opciones de un mismo filtro sin perder las demás (RF-02)', () => {
    const { result } = renderAt('/catalogo?tipo=camisetas');
    act(() => result.current.toggle('tipo', 'shorts'));
    expect(result.current.query.tipo).toEqual(['camisetas', 'shorts']);
    act(() => result.current.toggle('tipo', 'camisetas'));
    expect(result.current.query).toEqual({ tipo: ['shorts'] });
  });
});
