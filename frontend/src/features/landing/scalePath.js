const PATH_TOKEN = /[a-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

/** Escala un recorte `path("…")` por ejes. Solo admite comandos de pares x y más H y V: los recortes de las cartas no usan arcos. */
export function scalePath(clipPath, scaleX, scaleY) {
  let command = '';
  let coordinate = 0;
  const data = clipPath.slice(clipPath.indexOf('"') + 1, clipPath.lastIndexOf('"'));
  const scaled = data.match(PATH_TOKEN).map((token) => {
    if (/[a-z]/i.test(token)) {
      command = token.toUpperCase();
      coordinate = 0;
      return token;
    }
    const isY = command === 'V' || (command !== 'H' && coordinate++ % 2 === 1);
    return String(Number(token) * (isY ? scaleY : scaleX));
  });
  return `path("${scaled.join(' ')}")`;
}
