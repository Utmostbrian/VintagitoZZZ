import { useCart } from '@/hooks/useCart';
import { EVENT_NAMES, track } from '@/lib/analytics';

/** Agregar una prenda al carrito desde la tarjeta o la ficha registra add_to_cart (RF-25). */
export function useAddToCart(product) {
  const { add, has } = useCart();
  const addToCart = () => {
    add(product._id);
    track(EVENT_NAMES.addToCart, { product_id: product._id, precio: product.precio });
  };
  return { inCart: has(product._id), addToCart };
}
