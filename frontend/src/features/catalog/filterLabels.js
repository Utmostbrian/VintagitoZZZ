import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { formatPrice } from '@/lib/money';

/** Nombre visible de cada filtro de GET /api/productos (RF-02, RF-03). */
export const FILTER_LABELS = {
  estilo: 'Estilo',
  coleccion: 'Colección',
  tipo: 'Tipo',
  talla: 'Talla',
  estado: 'Disponibilidad',
  precio_min: 'Precio desde',
  precio_max: 'Precio hasta',
  q: 'Búsqueda',
};

const nameBySlug = (items, slug) => items.find((item) => item.slug === slug)?.nombre ?? slug;

/** Texto de un valor de filtro: los slugs se muestran con el nombre que trae la API. */
export function filterValueLabel({ key, value }, { styles, types }) {
  if (key === 'estilo') return nameBySlug(styles, value);
  if (key === 'coleccion') return nameBySlug(styles.flatMap((style) => style.colecciones ?? []), value);
  if (key === 'tipo') return nameBySlug(types, value);
  if (key === 'estado') return STOCK_LABELS[value] ?? value;
  if (key === 'precio_min' || key === 'precio_max') return formatPrice(Number(value));
  return value;
}

export const resultsLabel = (total) => `${total} ${total === 1 ? 'resultado' : 'resultados'}`;
