/** Píldora seleccionable de los wireframes (estilos del catálogo): negra cuando está activa. */
export function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 min-w-[8rem] rounded-full border-2 border-ink px-5 text-lg leading-none lg:min-w-[165px] lg:text-2xl ${
        selected ? 'bg-ink font-semibold text-paper' : 'bg-paper hover:bg-canvas'
      }`}
    >
      {children}
    </button>
  );
}
