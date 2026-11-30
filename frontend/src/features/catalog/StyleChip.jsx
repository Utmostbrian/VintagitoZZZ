/**
 * Píldora de estilo del catálogo igual al wireframe: 165×40 con rx=19 y borde de 2 px. El pseudo-elemento desborda
 * 4 px arriba y abajo para que el área táctil pase de los 40 px dibujados sin cambiar el dibujo.
 */
export function StyleChip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative flex h-[40px] min-w-[8rem] items-center justify-center rounded-[19px] border-2 border-ink px-5 font-sans whitespace-nowrap text-lg leading-none before:absolute before:inset-x-0 before:-inset-y-[4px] before:content-[''] lg:min-w-[165px] lg:flex-1 lg:px-0 ${
        selected ? 'bg-ink text-paper' : 'bg-paper text-ink'
      }`}
    >
      {children}
    </button>
  );
}
