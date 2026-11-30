// Una reserva vencida que reservaJob aún no liberó ya se muestra como disponible.
const isExpiredReservation = (product, now) =>
  product.estado_stock === 'reservada' && Boolean(product.reservado_hasta) && new Date(product.reservado_hasta) < now;

/** Estado de stock que ve el público (necesita estado_stock y reservado_hasta). */
export const effectiveStockState = (product, now = new Date()) =>
  (isExpiredReservation(product, now) ? 'disponible' : product.estado_stock);

/** Filtro de MongoDB de las prendas cuyo effectiveStockState es «disponible». */
export const availableStockFilter = (now = new Date()) => ({
  $or: [{ estado_stock: 'disponible' }, { estado_stock: 'reservada', reservado_hasta: { $lt: now } }],
});
