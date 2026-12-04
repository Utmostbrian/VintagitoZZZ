// Trazados copiados de los wireframes móviles de la barra («01 · Home — MÓVIL» y «01 · Home _ Barra de búsqueda —
// MÓVIL») con sus coordenadas del lienzo de 892 px. La caja de cada viewBox incluye el medio trazo de 2,5 px que
// sobresale del dibujo; quien lo usa la ubica con -inset-[2.5px] sobre la caja del control.

function MagnifierIcon({ viewBox, ring, handle }) {
  return (
    <svg aria-hidden="true" viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth="5" className="absolute -inset-[2.5px]">
      <path d={ring} />
      <path d={handle} strokeLinecap="round" />
    </svg>
  );
}

/** Lupa de la barra negra: trazo de 5 px sobre la caja de 56 × 61,3 del wireframe. */
export function BarSearchIcon() {
  return (
    <MagnifierIcon
      viewBox="655.5 24.5 61.09 66.31"
      ring="M703.405 51.8169C703.405 65.5229 693.241 76.6338 680.702 76.6338C668.164 76.6338 658 65.5229 658 51.8169C658 38.1109 668.164 27 680.702 27C693.241 27 703.405 38.1109 703.405 51.8169Z"
      handle="M698.064 70.7969L714.09 88.3147"
    />
  );
}

/** Lupa dentro del campo de búsqueda móvil: trazo de 5 px sobre la caja de 36 × 36,7 del wireframe. */
export function FieldSearchIcon() {
  return (
    <MagnifierIcon
      viewBox="703.5 45.32 41 41.7"
      ring="M735.142 62.6788C735.142 70.8828 728.619 77.5335 720.571 77.5335C712.524 77.5335 706 70.8828 706 62.6788C706 54.4749 712.524 47.8242 720.571 47.8242C728.619 47.8242 735.142 54.4749 735.142 62.6788Z"
      handle="M731.715 74.0391L742 84.5247"
    />
  );
}

/** X de cerrar el menú y la búsqueda, tomada del PNG de 58 × 58 que pidió el usuario (03/12/2026): dos trazos rectos de 6 px con punta redonda. */
export function BarCloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 58 58" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" className="absolute inset-0 size-full">
      <path d="M3 3 55 55M55 3 3 55" />
    </svg>
  );
}
