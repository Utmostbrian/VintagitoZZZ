/**
 * Píldora seleccionable de los estilos del catálogo: negra y en negrita cuando está activa. Mide 40 px de alto como en
 * el wireframe; el pseudo-elemento lleva el área táctil a 44 px sin cambiar el dibujo. Desde lg crece desde 165 px para
 * que la fila llegue al margen derecho como en el wireframe, con el texto centrado sin relleno lateral.
 * Acepta `className` para sobrescribir utilitarios (por ejemplo el radio) desde quien la use, sin tocar este componente.
 */
export function Chip({ selected, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative h-10 min-w-[8rem] rounded-full border-2 border-ink px-5 font-sans whitespace-nowrap text-lg leading-none before:absolute before:inset-x-0 before:-inset-y-[4px] before:content-[''] lg:min-w-[165px] lg:flex-1 lg:px-0 lg:pb-[2px] lg:text-2xl ${selected ? 'bg-ink font-bold text-paper' : 'bg-paper hover:bg-canvas'} ${className}`}
    >
      {children}
    </button>
  );
}
