import { formatPrice } from '@/lib/money';

/** Estados que el admin elige en la columna Estado; «vendida» se ve como «Agotado». */
export const MANUAL_STOCK_STATES = ['disponible', 'vendida'];

export const ORDER_STATE_LABELS = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  pagado: 'Pagado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const garmentCount = (count) => `${count} ${count === 1 ? 'prenda' : 'prendas'}`;
// Una prenda reservada sigue a su pedido: el cambio vale para el pedido entero y el aviso cuenta sus prendas.
const wholeOrder = ({ codigo_orden: code, prendas }) => `Afecta al pedido ${code} completo, con ${garmentCount(prendas)}`;

const STOCK_CHANGE_DIALOGS = {
  disponible: {
    vendida: {
      title: '¿Marcar agotada?',
      message: (product) =>
        `${product.titulo} pasa a Agotado: se registra la venta por ${formatPrice(product.precio)}, sin cliente, y cuenta en Finanzas.`,
    },
  },
  vendida: {
    disponible: {
      title: '¿Volver a Disponible?',
      message: (product) =>
        `${product.titulo} vuelve a Disponible: se anula su venta (si vino de un pedido web, queda como devolución) y la venta deja de contar en Finanzas.`,
    },
  },
  reservada: {
    vendida: {
      title: '¿Marcar vendida?',
      message: (product) => `${wholeOrder(product.pedido)}: se cobra el pedido y se registra la venta en Finanzas.`,
    },
    disponible: {
      title: '¿Cancelar pedido?',
      message: (product) => `${wholeOrder(product.pedido)}: se cancela y sus prendas vuelven a Disponible.`,
    },
  },
};

/** Título y texto del modal que confirma pasar la prenda de su estado actual a `target`. */
export function stockChangeDialog({ product, target }) {
  const dialog = STOCK_CHANGE_DIALOGS[product.estado_stock][target];
  return { title: dialog.title, message: dialog.message(product) };
}
