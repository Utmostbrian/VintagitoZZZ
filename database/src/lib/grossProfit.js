/** Ganancia bruta de una prenda: precio de venta menos precio de compra; null si el costo no está cargado (TRD §5). */
export const grossProfit = (salePrice, purchasePrice) => (purchasePrice == null ? null : salePrice - purchasePrice);
