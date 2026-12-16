import { formatPrice } from '@/lib/money';

/** Estados que el admin elige a mano en la columna Estado; «vendida» se ve como «Agotado». */
export const MANUAL_STOCK_STATES = ['disponible', 'vendida'];

/** Una venta web o una reserva siguen su pedido: solo la prenda disponible o la vendida a mano cambian desde la lista. */
export const canChangeStock = (product) =>
  product.estado_stock === 'disponible' || (product.estado_stock === 'vendida' && product.venta_manual === true);

const COUNTED_IN = 'finanzas, el dashboard y la predicción';

export const STOCK_CHANGE_DIALOGS = {
  vendida: {
    title: '¿Marcar agotada?',
    message: (product) =>
      `${product.titulo} pasa a Agotado: se registra una venta manual por ${formatPrice(product.precio)}, sin cliente, que cuenta en ${COUNTED_IN}.`,
  },
  disponible: {
    title: '¿Volver a Disponible?',
    message: (product) => `${product.titulo} vuelve a Disponible: se anula la venta manual y deja de contar en ${COUNTED_IN}.`,
  },
};
