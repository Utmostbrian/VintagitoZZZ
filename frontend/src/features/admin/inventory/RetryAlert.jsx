/** Aviso de carga fallida con «Reintentar», el mismo en cada bloque del inventario. */
export function RetryAlert({ message, onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex items-center gap-4 ${className}`}>
      <p>{message}</p>
      <button type="button" onClick={onRetry} className="min-h-11 underline">
        Reintentar
      </button>
    </div>
  );
}

/** Aviso de taxonomías sin cargar, compartido por el inventario y el alta desde Inicio. */
export function TaxonomiesRetryAlert({ taxonomies, className }) {
  return <RetryAlert message={`No se pudieron cargar las categorías: ${taxonomies.error.message}`} onRetry={taxonomies.reload} className={className} />;
}
