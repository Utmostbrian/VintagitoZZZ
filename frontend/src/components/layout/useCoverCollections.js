import { useSite } from '@/context/SiteContext';

/** Los estilos de «Nuestras Colecciones» en el orden de la portada: la lista del menú «Colecciones». */
export function useCoverCollections() {
  const { data } = useSite();
  if (!data) return [];
  const styleBySlug = new Map(data.styles.map((style) => [style.slug, style]));
  return data.site.colecciones_portada.map((card) => styleBySlug.get(card.estilo)).filter(Boolean);
}
