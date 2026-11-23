import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/** Filtros de GET /api/productos (TRD §4) que admiten varias opciones a la vez (RF-02). */
const LIST_KEYS = ['estilo', 'coleccion', 'tipo', 'talla', 'estado'];
const VALUE_KEYS = ['precio_min', 'precio_max', 'q'];

const splitList = (value) => (value ? value.split(',').filter(Boolean) : []);

/**
 * Filtros del catálogo guardados en la URL: se pueden compartir, sobreviven al botón atrás y
 * cambian el listado sin recargar la página. El resto de parámetros (p. ej. ?prenda) no se toca.
 */
export function useFilters() {
  const [params, setParams] = useSearchParams();

  const query = useMemo(() => {
    const result = {};
    LIST_KEYS.forEach((key) => {
      const values = splitList(params.get(key));
      if (values.length) result[key] = values;
    });
    VALUE_KEYS.forEach((key) => {
      if (params.get(key)) result[key] = params.get(key);
    });
    return result;
  }, [params]);

  const active = useMemo(
    () =>
      Object.entries(query).flatMap(([key, value]) =>
        Array.isArray(value) ? value.map((item) => ({ key, value: item })) : [{ key, value }],
      ),
    [query],
  );

  const update = useCallback(
    (key, nextValue) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (nextValue) next.set(key, nextValue);
        else next.delete(key);
        return next;
      }),
    [setParams],
  );

  const toggle = useCallback(
    (key, value) => {
      const values = splitList(params.get(key));
      const next = values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
      update(key, next.join(','));
    },
    [params, update],
  );

  const remove = useCallback(
    (key, value) => (LIST_KEYS.includes(key) ? toggle(key, value) : update(key, '')),
    [toggle, update],
  );

  return { query, active, toggle, remove, setValue: update };
}
