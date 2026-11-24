/**
 * Píldora seleccionable de los estilos del catálogo: negra y en negrita cuando está activa. Mide 165×40 como en
 * el wireframe; el pseudo-elemento lleva el área táctil a 44 px sin cambiar el dibujo. Desde lg el texto va centrado
 * sin relleno lateral, como en el wireframe, para que la negrita quepa en una línea.
 */
export function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative h-10 min-w-[8rem] rounded-full border-2 border-ink px-5 font-sans whitespace-nowrap text-lg leading-none before:absolute before:inset-x-0 before:-inset-y-[4px] before:content-[''] lg:w-[165px] lg:px-0 lg:pb-[2px] lg:text-2xl ${
        selected ? 'bg-ink font-bold text-paper' : 'bg-paper hover:bg-canvas'
      }`}
    >
      {children}
    </button>
  );
}
