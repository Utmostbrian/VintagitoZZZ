const PAW_COUNT = 17;

/**
 * Fila decorativa del pie de las pantallas de acceso. Los wireframes dibujan huellas de pata,
 * que no vienen en Assets/: se usa la cara del gato del set (docs/DISENO.md, pendiente para UI).
 */
export function PawRow() {
  return (
    <div aria-hidden="true" className="mt-12 flex h-[110px] justify-between overflow-hidden px-4 md:px-[53px]">
      {Array.from({ length: PAW_COUNT }, (_, index) => (
        <img
          key={index}
          src="/assets/mascot/logoprincipal.webp"
          alt=""
          width="46"
          height="46"
          className="size-[46px] shrink-0 even:mt-[52px]"
        />
      ))}
    </div>
  );
}
