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
