const TEETH = 8;
const TOOTH_DEPTH = '2.75rem';

/** Borde dentado del ticket del wireframe CARRITO: TEETH dientes arriba y abajo. */
function zigzagPolygon() {
  const step = 100 / TEETH;
  const teeth = Array.from({ length: TEETH }, (_, index) => index);
  const top = teeth.flatMap((index) => [`${(index + 0.5) * step}% 0`, `${(index + 1) * step}% ${TOOTH_DEPTH}`]);
  const bottom = teeth
    .toReversed()
    .flatMap((index) => [`${(index + 0.5) * step}% 100%`, `${index * step}% calc(100% - ${TOOTH_DEPTH})`]);
  return `polygon(0 ${TOOTH_DEPTH}, ${top.join(', ')}, 100% calc(100% - ${TOOTH_DEPTH}), ${bottom.join(', ')})`;
}

const ZIGZAG_CLIP_PATH = zigzagPolygon();

/** Ticket gris dentado con sombra y la marca arriba (wireframe CARRITO), compartido por el resumen y la confirmación. */
export function ReceiptTicket({ labelledBy, className = '', children }) {
  return (
    <section aria-labelledby={labelledBy} className={`drop-shadow-[var(--shadow-receipt)] ${className}`}>
      <div className="h-full bg-receipt px-6 py-20 sm:px-14" style={{ clipPath: ZIGZAG_CLIP_PATH }}>
        <p className="text-center font-display text-3xl uppercase">Vintagitozzz</p>
        {children}
      </div>
    </section>
  );
}
