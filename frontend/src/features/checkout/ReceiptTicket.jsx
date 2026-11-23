// Dientes del ticket del wireframe CARRITO (537 px de ancho): x del valle izquierdo, la punta y el valle derecho de cada uno.
const TICKET_WIDTH = 537;
const TEETH = [
  [0.542, 33, 65.458],
  [67.688, 101, 134.312],
  [135.688, 169, 202.31],
  [203.69, 237, 270.31],
  [273.18, 303.5, 333.82],
  [336.47, 368.5, 400.53],
  [401.98, 437, 472.02],
  [472.47, 504.5, 536.53],
];
const TOOTH_DEPTH = '46.065px';

const percent = (x) => `${((x / TICKET_WIDTH) * 100).toFixed(3)}%`;

/** Arriba las puntas tocan el borde y los valles quedan a TOOTH_DEPTH; abajo es el mismo borde reflejado. */
function zigzagPolygon() {
  const top = TEETH.flatMap(([left, tip, right]) => [`${percent(left)} ${TOOTH_DEPTH}`, `${percent(tip)} 0`, `${percent(right)} ${TOOTH_DEPTH}`]);
  const valley = `calc(100% - ${TOOTH_DEPTH})`;
  const bottom = TEETH.toReversed().flatMap(([left, tip, right]) => [`${percent(right)} ${valley}`, `${percent(tip)} 100%`, `${percent(left)} ${valley}`]);
  return `polygon(0 ${TOOTH_DEPTH}, ${top.join(', ')}, 100% ${TOOTH_DEPTH}, 100% ${valley}, ${bottom.join(', ')}, 0 ${valley})`;
}

const ZIGZAG_CLIP_PATH = zigzagPolygon();

/** Ticket gris dentado con sombra y la marca arriba (wireframe CARRITO), compartido por el resumen y la confirmación. */
export function ReceiptTicket({ labelledBy, className = '', children }) {
  return (
    <section aria-labelledby={labelledBy} className={`drop-shadow-[var(--shadow-receipt)] ${className}`}>
      <div className="h-full bg-receipt px-6 pt-24 pb-20 lg:pt-[157.86px] lg:pr-[30px] lg:pl-[25px]" style={{ clipPath: ZIGZAG_CLIP_PATH }}>
        <p className="text-center font-display text-[1.6875rem] leading-none uppercase lg:pl-[15.2px]">Vintagitozzz</p>
        {children}
      </div>
    </section>
  );
}
