import { Dropdown } from './Dropdown';

/** Filtro «Categoría» de la tabla: «Todo» o uno o más tipos de prenda. */
export function CategoryFilter({ types, selected, onChange }) {
  const options = [
    { value: '', label: 'Todo', checked: !selected.length },
    ...types.map((type) => ({ value: type.slug, label: type.nombre, checked: selected.includes(type.slug) })),
  ];
  const toggle = (slug) => {
    if (!slug) return onChange([]);
    return onChange(selected.includes(slug) ? selected.filter((item) => item !== slug) : [...selected, slug]);
  };
  return <Dropdown label="Categoría" legend="Filtrar por categoría" type="checkbox" options={options} onSelect={toggle} />;
}
