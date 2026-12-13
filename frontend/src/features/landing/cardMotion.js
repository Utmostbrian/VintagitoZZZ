export const FADE_IN = [{ opacity: 0 }, { opacity: 1 }];

/**
 * Esquina y tamaño de una tarjeta en px CSS respecto de container: getBoundingClientRect cuenta el transform en curso y
 * el zoom del lienzo; medir respecto del contenedor descuenta el scroll y dividir por el zoom devuelve los px que el
 * navegador vuelve a escalar.
 */
export function layoutBox(element, container = element.parentElement) {
  const card = element.getBoundingClientRect();
  const origin = container.getBoundingClientRect();
  const zoom = element.currentCSSZoom ?? 1;
  return {
    x: (card.left - origin.left) / zoom,
    y: (card.top - origin.top) / zoom,
    width: card.width / zoom,
    height: card.height / zoom,
  };
}

/** Transform que deja en before una tarjeta que ya está en after. */
export const offsetTransform = (before, after) => `translate(${before.x - after.x}px, ${before.y - after.y}px)`;

// FLIP: la tarjeta arranca en su caja anterior y llega a la nueva con translate y su tamaño real, sin scale: ni el
// trazo ni la foto se estiran.
export const slideKeyframes = (before, after) => [
  { transform: offsetTransform(before, after), width: `${before.width}px`, height: `${before.height}px` },
  { transform: 'none', width: `${after.width}px`, height: `${after.height}px` },
];

// La tarjeta que da la vuelta por el extremo de una pila se desvanece en su caja anterior y reaparece en la nueva:
// cambiar de lugar a mitad de camino evita que cruce sobre las demás.
export const fadeAcrossKeyframes = (before, after) => {
  const from = offsetTransform(before, after);
  return [
    { transform: from, opacity: 1 },
    { transform: from, opacity: 0, offset: 0.5 },
    { transform: 'none', opacity: 0, offset: 0.5 },
    { transform: 'none', opacity: 1 },
  ];
};
