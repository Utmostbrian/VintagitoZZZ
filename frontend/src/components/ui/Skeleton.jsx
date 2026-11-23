/** Bloque de carga con el tamaño final para que la página no salte (RNF-01, CLS). */
export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse bg-field ${className}`} />;
}
