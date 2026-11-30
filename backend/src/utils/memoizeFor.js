/**
 * Caché en memoria de una carga asíncrona durante ttlMs. Guarda la promesa para que las peticiones
 * simultáneas compartan una sola carga, y la descarta si falla para reintentar en la siguiente.
 */
export function memoizeFor(ttlMs, load, now = Date.now) {
  let pending;
  let expiresAt = 0;
  return () => {
    if (!pending || now() >= expiresAt) {
      expiresAt = now() + ttlMs;
      pending = load().catch((error) => {
        pending = undefined;
        throw error;
      });
    }
    return pending;
  };
}
