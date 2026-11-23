import { useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { adminCollections, adminGarmentTypes, adminStyles } from '@/services/adminService';

const loadTaxonomies = () =>
  Promise.all([adminGarmentTypes.list(), adminCollections.list(), adminStyles.list()]).then(([types, collections, styles]) => ({
    types,
    collections,
    styles,
  }));

/**
 * Tipos, colecciones y estilos que eligen el filtro y el formulario de prendas. `loaded` es la
 * última carga buena: una recarga fallida deja `data` en null y no debe desmontar el formulario
 * abierto ni perder su borrador.
 */
export function useTaxonomies() {
  const taxonomies = useAsync(loadTaxonomies, []);
  const [loaded, setLoaded] = useState(null);
  if (taxonomies.data && taxonomies.data !== loaded) setLoaded(taxonomies.data);
  return { ...taxonomies, loaded };
}
