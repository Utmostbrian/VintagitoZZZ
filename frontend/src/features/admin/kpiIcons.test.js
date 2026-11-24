import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const iconsDir = path.resolve(import.meta.dirname, '../../../public/assets/icons');
const readIcon = (name) => readFileSync(path.join(iconsDir, `${name}.svg`), 'utf8');
const pathsOf = (svg) => [...svg.matchAll(/<(?:path|ellipse)\b[^>]*?(?:\bd="([^"]+)"|\b(cx="[^"]+" cy="[^"]+" rx="[^"]+" ry="[^"]+"))/g)].map(([, d, ellipse]) => d ?? ellipse);
const numberAttribute = (svg, name) => Number(svg.match(new RegExp(`\\b${name}="([\\d.]+)"`))[1]);

// Caja del ícono y grosor del trazo en el lienzo de 1440 px de cada wireframe; coins no tiene copia base en el repo.
const KPI_VARIANTS = [
  { variant: 'trending-up-kpi', asset: 'trending-up', box: [48.5, 32.5], wireframeStroke: 3.5 },
  { variant: 'trending-down-kpi', asset: 'trending-down', box: [48.5, 32.5], wireframeStroke: 3.5 },
  { variant: 'bag-kpi', asset: 'bag', box: [50, 59.2], wireframeStroke: 3.2 },
  { variant: 'coins-summary', box: [81, 86], wireframeStroke: 7 },
];

describe('íconos de los KPI', () => {
  it.each(KPI_VARIANTS.filter(({ asset }) => asset))('$variant repite el trazado de $asset.svg', ({ variant, asset }) => {
    expect(pathsOf(readIcon(variant))).toEqual(pathsOf(readIcon(asset)));
  });

  it.each(KPI_VARIANTS)('$variant, contenido en su caja, dibuja el grosor del wireframe', ({ variant, box: [boxWidth, boxHeight], wireframeStroke }) => {
    const svg = readIcon(variant);
    const [, , viewWidth, viewHeight] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const containScale = Math.min(boxWidth / viewWidth, boxHeight / viewHeight);
    expect(numberAttribute(svg, 'stroke-width') * containScale).toBeCloseTo(wireframeStroke, 1);
  });
});
