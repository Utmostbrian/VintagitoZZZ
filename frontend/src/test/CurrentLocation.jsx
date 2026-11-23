import { useLocation } from 'react-router';

/** Expone la ruta actual del router en memoria para que las pruebas verifiquen redirecciones. */
export function CurrentLocation() {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{`${pathname}${search}`}</output>;
}
