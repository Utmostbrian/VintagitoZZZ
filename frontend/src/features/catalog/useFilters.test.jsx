import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useFilters } from './useFilters';

const renderAt = (url) =>
  renderHook(() => useFilters(), { wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter> });

describe('useFilters', () => {
  it('lee los filtros de la URL y deja fuera la ficha abierta', () => {
    const { result } = renderAt('/catalogo?tipo=camisetas,shorts&precio_max=80&q=nike&prenda=prd-1');
    expect(result.current.query).toEqual({ tipo: ['camisetas', 'shorts'], precio_max: '80', q: 'nike' });
  });

  it('suma y quita opciones de un mismo filtro sin perder las demás (RF-02)', () => {
    const { result } = renderAt('/catalogo?tipo=camisetas');
    act(() => result.current.toggle('tipo', 'shorts'));
    expect(result.current.query.tipo).toEqual(['camisetas', 'shorts']);
    act(() => result.current.toggle('tipo', 'camisetas'));
    expect(result.current.query).toEqual({ tipo: ['shorts'] });
  });

  it('lista los filtros activos como etiquetas quitables', () => {
    const { result } = renderAt('/catalogo?talla=M&precio_min=20');
    expect(result.current.active).toEqual([
      { key: 'talla', value: 'M' },
      { key: 'precio_min', value: '20' },
    ]);
    act(() => result.current.remove('talla', 'M'));
    expect(result.current.query).toEqual({ precio_min: '20' });
  });
});
