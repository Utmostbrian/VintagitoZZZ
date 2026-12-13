import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

// Solo los filtros con control en el wireframe CATÁLOGO: chips de estilo, «Categorías» y el buscador
// de la barra. Uno sin control filtraría sin que el comprador pudiera verlo ni quitarlo (cambio 7).
const LIST_KEYS = ['estilo', 'tipo'];
/** Parámetro del buscador de la barra; también lo anuncia el SearchAction de la portada. */
export const SEARCH_PARAM = 'q';
const VALUE_KEYS = [SEARCH_PARAM];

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

  const update = useCallback(
    (key, nextValue, navigateOptions) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (nextValue) next.set(key, nextValue);
        else next.delete(key);
        return next;
      }, navigateOptions),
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

  return { query, toggle, setValue: update };
}
