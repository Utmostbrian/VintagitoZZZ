const PAW_PITCH = 158;

// Esquina (x, y) de cada fila en el lienzo de 1440 px del wireframe, relativa a la primera fila.
const PAW_ROWS = [
  { left: 100, top: 0, count: 9 },
  { left: 179, top: 51, count: 8 },
];

const PAWS = PAW_ROWS.flatMap(({ left, top, count }) =>
  Array.from({ length: count }, (_, index) => ({ left: left + index * PAW_PITCH, top })),
);

/**
 * Fila de huellas del pie de las pantallas de acceso. Cada huella repite la caja del SVG
 * (54×49 girada 90° sobre su esquina) y el recorte de su patrón sobre huellas.webp; el lienzo
 * de 1440 px se centra y se recorta en anchos menores.
 */
export function PawRow() {
  return (
    <div aria-hidden="true" className="relative mt-[45px] h-[105px] overflow-hidden">
      <div className="absolute inset-y-0 left-1/2 w-[1440px] -translate-x-1/2">
        {PAWS.map(({ left, top }) => (
          <div
            key={`${left}-${top}`}
            className="absolute h-[49px] w-[54px] origin-top-left rotate-90 overflow-hidden"
            style={{ left, top }}
          >
            <img
              src="/assets/mascot/huellas.webp"
              alt=""
              className="absolute top-[-693.333%] left-[-421.906%] h-[876.667%] w-[800.185%] max-w-none"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
