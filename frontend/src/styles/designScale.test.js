import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const stylesDir = import.meta.dirname;
const srcDir = path.resolve(stylesDir, '..');
const themeCss = readFileSync(path.join(stylesDir, 'theme.css'), 'utf8');
const compact = (css) => css.replace(/\s+/g, ' ');
const DESIGN_SCALE = Number(compact(themeCss).match(/@variant lg \{ --design-scale: ([\d.]+); \}/)?.[1]);
// Corte lg por defecto de Tailwind: desde él rige la escala.
const LG_BREAKPOINT_PX = 1024;
const breakpointRem = (name) => Number(themeCss.match(new RegExp(`--breakpoint-${name}: ([\\d.]+)rem;`))?.[1]);

const sourceFiles = readdirSync(srcDir, { recursive: true })
  .filter((file) => /\.(jsx?|css)$/.test(file) && !/\.test\.jsx?$/.test(file) && !file.endsWith('theme.css'))
  .map((file) => ({ file, source: readFileSync(path.join(srcDir, file), 'utf8') }));

// jsdom no aplica CSS: estas reglas son el contrato; la medición en Brave a 1470, 1440 y 360 px va en el PR.
describe('escala de diseño 0,67 desde lg', () => {
  it('la escala vale 1 bajo lg y 0,67 desde lg, aplicada con zoom sobre html', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/:root \{[^}]*--design-scale: 1;/);
    expect(css).toMatch(/@variant lg \{ --design-scale: 0\.67; \}/);
    expect(css).toMatch(/html \{[^}]*zoom: var\(--design-scale\);/);
  });

  it('el alto de la ventana se compensa con la escala en un solo lugar', () => {
    expect(compact(themeCss)).toMatch(/--viewport-height: calc\(100dvh \/ var\(--design-scale\)\);/);
  });

  it('ningún componente usa unidades de la ventana sin pasar por --viewport-height', () => {
    const offenders = sourceFiles.filter(({ source }) => /[\d-][dsl]?vh\b|[hw]-screen\b/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });

  // Las media queries leen el ancho real y el lienzo mide el ancho real / escala: un corte de lienzo se escala, y si
  // ese ancho ya se alcanza en lg (con 0,67 el lienzo mide 1528 px en lg) el corte coincide con lg.
  it.each([
    ['xl', 1280],
    ['wireframe', 1440],
  ])('el corte %s se activa cuando el lienzo escalado llega a %i px', (name, canvasWidth) => {
    expect(breakpointRem(name) * 16).toBeCloseTo(Math.max(LG_BREAKPOINT_PX, canvasWidth * DESIGN_SCALE), 5);
  });

  it('ningún componente usa cortes arbitrarios ni 2xl, que no compensan la escala', () => {
    const offenders = sourceFiles.filter(({ source }) => /\b(min|max)-\[[\d.]+(rem|px)\]:|\b2xl:/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });
});
