/**
 * Píldora de estilo del catálogo igual al wireframe: 165×40 de ancho fijo con rx=19, borde de 2 px, texto de 24 px y la elegida
 * rellena de negro en negrita. El pseudo-elemento desborda 4 px arriba y abajo para que el área táctil pase de los 40 px
 * dibujados sin cambiar el dibujo. Solo se muestra desde lg: bajo lg los estilos van en «Filtrar».
 */
export function StyleChip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative flex h-[40px] w-[165px] shrink-0 items-center justify-center rounded-[19px] border-2 border-ink font-sans text-2xl leading-none whitespace-nowrap before:absolute before:inset-x-0 before:-inset-y-[4px] before:content-[''] ${
        selected ? 'bg-ink font-bold text-paper' : 'bg-paper text-ink'
      }`}
    >
      {children}
    </button>
  );
}
