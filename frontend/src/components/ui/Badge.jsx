const STOCK_LABELS = {
  disponible: 'Disponible',
  reservada: 'Reservada',
  vendida: 'Vendida',
};

/** Etiqueta negra de estado de la prenda (tarjeta del catálogo). */
export function StockBadge({ status, className = '' }) {
  return (
    <span className={`inline-block bg-ink px-1.5 py-0.5 font-heading text-base leading-tight text-paper ${className}`}>
      {STOCK_LABELS[status] ?? status}
    </span>
  );
}
