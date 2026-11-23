import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCart } from '@/hooks/useCart';
import { db } from '@/mocks/db';
import { CartProvider } from './CartContext';

const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;

describe('CartProvider', () => {
  it('no agrega dos veces la misma prenda (RF-07) y persiste solo IDs', () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => {
      result.current.add('prd-1');
      result.current.add('prd-1');
    });
    expect(result.current.count).toBe(1);
    expect(JSON.parse(localStorage.getItem('vtz-carrito'))[0]).toEqual({ id: 'prd-1', addedAt: expect.any(String) });
  });

  it('retira las prendas que ya no están disponibles (RF-08)', async () => {
    const [available, sold] = db.products;
    sold.estado_stock = 'vendida';
    available.estado_stock = 'disponible';
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => {
      result.current.add(available._id);
      result.current.add(sold._id);
    });
    let lost;
    await act(async () => {
      lost = await result.current.reconcile();
    });
    expect(lost).toEqual([sold._id]);
    await waitFor(() => expect(result.current.ids).toEqual([available._id]));
  });
});
