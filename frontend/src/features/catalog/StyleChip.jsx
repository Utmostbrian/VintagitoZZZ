/**
 * Píldora de estilo del catálogo igual al wireframe SVG `img_liquidblue_camisetas1 16.svg`:
 * rect 163×38 con rx=19, borde 2px negro y trazo redondeado, dentro de un contenedor 165×40.
 * Componente aparte del `Chip` compartido para no alterar otras pantallas; solo el catálogo lo usa.
 */
export function StyleChip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative flex h-[40px] min-w-[8rem] items-center justify-center rounded-[19px] border-2 border-ink px-5 font-sans whitespace-nowrap text-lg leading-none lg:min-w-[165px] lg:flex-1 lg:px-0 ${
        selected ? 'bg-ink text-paper' : 'bg-paper text-ink'
      }`}
    >
      {children}
    </button>
  );
}
