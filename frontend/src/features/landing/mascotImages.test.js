import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const publicDir = path.resolve(import.meta.dirname, '../../../public');

// Ancho de un WebP extendido (VP8X), el formato que deja ImageMagick cuando la imagen tiene transparencia.
const webpWidth = (file) => {
  const bytes = readFileSync(path.join(publicDir, file));
  expect(bytes.toString('ascii', 12, 16)).toBe('VP8X');
  return bytes.readUIntLE(24, 3) + 1;
};

// drawnWidth: ancho mayor con que lo dibuja un wireframe (caja del SVG); sourceWidth: ancho del archivo de Assets.
const MASCOTS = [
  { file: 'assets/mascot/logo-logosinfondo.webp', drawnWidth: 576, sourceWidth: 2250 },
  { file: 'assets/mascot/gato-asomandose.webp', drawnWidth: 509, sourceWidth: 1080 },
  { file: 'assets/mascot/gato-brazos-arriba.webp', drawnWidth: 765, sourceWidth: 1081 },
  { file: 'assets/mascot/gato-acostado.webp', drawnWidth: 516, sourceWidth: 500 },
];

describe('resolución de las mascotas de las páginas públicas', () => {
  it.each(MASCOTS)('$file trae el doble de su tamaño dibujado o todo lo que da el original', (mascot) => {
    expect(webpWidth(mascot.file)).toBeGreaterThanOrEqual(Math.min(2 * mascot.drawnWidth, mascot.sourceWidth));
  });
});
