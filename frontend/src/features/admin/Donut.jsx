const percentLabel = (share) => `${Math.round(share * 100)}%`;

/** Reparte el total entre los tramos; cada uno toma el anillo de su posición y los anillos se repiten en orden. */
function toSlices(segments, total, rings) {
  return segments.map((segment, index) => {
    const share = total > 0 ? segment.value / total : 0;
    return { ...segment, index, share, percent: percentLabel(share), ring: rings[index % rings.length] };
  });
}

/** Arcos desde las 12 en sentido horario; un tramo en cero no se dibuja porque su remate redondo dejaría un punto. */
function toArcs(slices) {
  let start = 0;
  return slices.flatMap((slice) => {
    const circumference = 2 * Math.PI * slice.ring.radius;
    const arc = { ...slice, circumference, offset: -start * circumference, length: slice.share * circumference };
    start += slice.share;
    return slice.share > 0 ? [arc] : [];
  });
}

function DonutLegend({ slices, legend }) {
  return (
    <ul aria-label={legend.label} className={legend.className}>
      {slices.map((slice) => (
        <li key={slice.key} className={legend.itemClassName}>
          <span aria-hidden="true" className={`${legend.swatchClassName} ${slice.ring.swatch}`} />
          <span data-legend-name className={legend.nameClassName}>
            {slice.label}
          </span>
          {legend.values(slice).map((value, index) => (
            <span key={index} className={legend.valueClassName}>
              {value}
            </span>
          ))}
        </li>
      ))}
    </ul>
  );
}

/**
 * Dona del panel: la misma lógica de diseño para todas las pantallas (la de «05 · Finanzas»).
 * `design` trae las medidas del wireframe de cada pantalla; los tramos y el centro vienen de los datos.
 */
export function Donut({ design, segments, total, center }) {
  const slices = toSlices(segments, total, design.rings);
  const arcs = toArcs(slices);
  const half = design.size / 2;
  // El primer tramo se dibuja al final para que su remate redondo quede encima, como en los wireframes.
  const drawOrder = [...arcs].reverse();
  return (
    <>
      <div className={`relative ${design.boxClassName}`}>
        <svg viewBox={`0 0 ${design.size} ${design.size}`} aria-hidden="true" className="size-full -rotate-90 overflow-visible">
          {drawOrder.map((arc) => (
            <circle
              key={arc.key}
              data-segment={arc.key}
              cx={half}
              cy={half}
              r={arc.ring.radius}
              fill="none"
              strokeWidth={arc.ring.width}
              strokeLinecap="round"
              strokeDasharray={`${arc.length} ${arc.circumference}`}
              strokeDashoffset={arc.offset}
              className={arc.ring.stroke}
            />
          ))}
        </svg>
        <p className={`absolute inset-0 flex flex-col items-center text-center ${design.centerClassName}`}>
          <span className={design.labelClassName}>{center.label}</span>
          <span className={design.valueClassName}>{center.value}</span>
        </p>
        {design.pills &&
          arcs.map((arc) => (
            <span
              key={arc.key}
              aria-hidden="true"
              className={`absolute flex items-center justify-center ${design.pills.className} ${design.pills.positions[arc.index]}`}
            >
              {arc.percent}
            </span>
          ))}
      </div>
      {slices.length > 0 && <DonutLegend slices={slices} legend={design.legend} />}
    </>
  );
}
