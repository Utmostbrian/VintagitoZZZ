import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const stylesDir = import.meta.dirname;
const srcDir = path.resolve(stylesDir, '..');
const themeCss = readFileSync(path.join(stylesDir, 'theme.css'), 'utf8');
const compact = (css) => css.replace(/\s+/g, ' ');

const sourceFiles = readdirSync(srcDir, { recursive: true })
  .filter((file) => /\.(jsx?|css)$/.test(file) && !/\.test\.jsx?$/.test(file) && !file.endsWith('theme.css'))
  .map((file) => ({ file, source: readFileSync(path.join(srcDir, file), 'utf8') }));

// jsdom no aplica CSS: estas reglas son el contrato; la medición en Brave a 1224, 1440 y 360 px va en el PR.
describe('escala de diseño 0,85 desde lg', () => {
  it('la escala vale 1 bajo lg y 0,85 desde lg, aplicada con zoom sobre html', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/:root \{[^}]*--design-scale: 1;/);
    expect(css).toMatch(/@variant lg \{ --design-scale: 0\.85; \}/);
    expect(css).toMatch(/html \{[^}]*zoom: var\(--design-scale\);/);
  });

  it('el alto de la ventana se compensa con la escala en un solo lugar', () => {
    expect(compact(themeCss)).toMatch(/--viewport-height: calc\(100dvh \/ var\(--design-scale\)\);/);
  });

  it('ningún componente usa unidades de la ventana sin pasar por --viewport-height', () => {
    const offenders = sourceFiles.filter(({ source }) => /[\d-][dsl]?vh\b|[hw]-screen\b/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });
});
