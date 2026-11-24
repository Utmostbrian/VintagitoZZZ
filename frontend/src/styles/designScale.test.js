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

  // Las media queries leen el ancho real y el lienzo mide el ancho real / escala: con 0,67 el lienzo ya mide 1528 px
  // en lg, así que el corte xl (1280 px de lienzo) coincide con lg.
  it('el corte xl se activa junto con lg', () => {
    expect(breakpointRem('xl') * 16).toBeCloseTo(Math.max(LG_BREAKPOINT_PX, 1280 * DESIGN_SCALE), 5);
  });

  // Pedido del responsable (23/11/2026): la página ocupa todo el ancho de la ventana, sin un lienzo de 1440 px centrado.
  it('desde lg el contenido no se encierra en un lienzo de ancho fijo', () => {
    expect(themeCss).not.toMatch(/--container-canvas/);
    const offenders = sourceFiles.filter(({ source }) => /max-w-canvas/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });

  // Un corrimiento en px quedaría fijo mientras el lienzo crece con la ventana (2149 px a 1440, 2866 a 1920).
  it('una ventana centrada lleva su centro a la fracción N/1440 del ancho de la ventana', () => {
    expect(compact(themeCss)).toMatch(
      /@utility wf-dialog-cx-\* \{ left: calc\(\(--value\(number\) \/ var\(--wireframe-width\) - 0\.5\) \* 100%\); \}/,
    );
  });

  it('ningún componente usa cortes arbitrarios ni 2xl, que no compensan la escala', () => {
    const offenders = sourceFiles.filter(({ source }) => /\b(min|max)-\[[\d.]+(rem|px)\]:|\b2xl:/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });
});
