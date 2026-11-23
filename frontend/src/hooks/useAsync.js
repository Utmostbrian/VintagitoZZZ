import { useCallback, useEffect, useState } from 'react';

/**
 * Ejecuta una carga asíncrona y expone sus estados (loading, success, error) para que cada
 * pantalla muestre carga, vacío y error sin repetir la misma lógica. `dependencies` funciona
 * como en useEffect: si cambia, la carga se repite. `reload` la repite a pedido.
 */
export function useAsync(load, dependencies) {
  // Se memoiza `load` con las dependencias que entrega quien llama, igual que useEffect.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const run = useCallback(load, dependencies);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ run: null, attempt: -1, status: 'loading', data: null, error: null });

  useEffect(() => {
    let active = true;
    run()
      .then((data) => active && setResult({ run, attempt, status: 'success', data, error: null }))
      .catch((error) => active && setResult({ run, attempt, status: 'error', data: null, error }));
    return () => {
      active = false;
    };
  }, [run, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const isCurrent = result.run === run && result.attempt === attempt;
  return { status: isCurrent ? result.status : 'loading', data: result.data, error: isCurrent ? result.error : null, reload };
}
