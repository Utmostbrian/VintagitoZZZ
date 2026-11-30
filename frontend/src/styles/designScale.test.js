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

  it('ningún componente usa cortes arbitrarios ni 2xl, que no compensan la escala', () => {
    const offenders = sourceFiles.filter(({ source }) => /\b(min|max)-\[[\d.]+(rem|px)\]:|\b2xl:/.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });

  // Cambio 40 (24/11/2026): el panel no estira sus columnas; su lienzo mide lo que el SVG y la escala sigue a la ventana.
  it('desde lg el panel y la 404 escalan con el ancho de la ventana sobre el lienzo del wireframe, con tope', () => {
    const css = compact(themeCss);
    expect(css).toMatch(
      /@supports \(zoom: calc\(100vw \/ 1px\)\) \{ :root:has\(\[data-admin-panel\], \[data-not-found\]\) \{ @variant lg \{ --design-scale: calc\(min\(100vw, var\(--admin-panel-max-width\)\) \/ \(var\(--wireframe-width\) \* 1px\)\); \} \} \}/,
    );
    expect(css).toMatch(/--wireframe-width: 1440;/);
    expect(css).toMatch(/--admin-panel-max-width: 2560px;/);
  });

  // Cambio 43 (30/11/2026): el lienzo móvil de 892 px lo pide cada página; html sigue en 1 bajo lg para no achicar la
  // barra, el pie ni las páginas que todavía no tienen maqueta móvil.
  it('bajo lg html no se escala: ninguna regla cambia --design-scale de la raíz', () => {
    expect(compact(themeCss)).not.toMatch(/:root[^{]*\{ @variant max-lg \{ --design-scale:/);
  });

  it('mobile-canvas escala solo su página sobre el lienzo móvil, sin repetir la escala de html', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/@utility mobile-canvas \{ @variant max-lg \{ zoom: calc\(var\(--mobile-canvas-scale\) \/ var\(--design-scale\)\);/);
    expect(css).toMatch(/@supports \(zoom: calc\(100vw \/ 1px\)\) \{ --mobile-canvas-scale: calc\(100vw \/ \(var\(--mobile-wireframe-width\) \* 1px\)\); \}/);
    expect(css).toMatch(/--mobile-wireframe-width: 892;/);
  });

  it('dentro de mobile-canvas la escala que leen tap-area y los demás cálculos es la del lienzo', () => {
    expect(compact(themeCss)).toMatch(/& > \* \{ --design-scale: var\(--mobile-canvas-scale\); \}/);
  });

  // El zoom del lienzo también agranda 100dvh: su alto real en unidades del lienzo se divide por la escala del lienzo.
  it('dentro de mobile-canvas --viewport-height mide el alto real de la ventana en unidades del lienzo', () => {
    expect(compact(themeCss)).toMatch(
      /@utility mobile-canvas \{ @variant max-lg \{ zoom: [^;]+; (?:\/\*[^*]*\*\/ )?--viewport-height: calc\(100dvh \/ var\(--mobile-canvas-scale\)\);/,
    );
  });

  // Firefox y Safari anterior a 18.2 no dividen longitudes: el lienzo se centra con su ancho fijo y baja por escalones.
  it('sin división de longitudes mobile-canvas escala por escalones que nunca superan el ancho de la ventana', () => {
    const css = compact(themeCss);
    expect(css).toMatch(
      /@supports not \(zoom: calc\(100vw \/ 1px\)\) \{ --mobile-canvas-step: 320; --mobile-canvas-scale: calc\(var\(--mobile-canvas-step\) \/ var\(--mobile-wireframe-width\)\); width: calc\(var\(--mobile-wireframe-width\) \* 1px\); margin-inline: auto;/,
    );
    const steps = [...css.matchAll(/@media \(min-width: (\d+)px\) \{ --mobile-canvas-step: (\d+); \}/g)];
    expect(steps.map(([, minWidth]) => Number(minWidth))).toEqual(expect.arrayContaining([360, 390, 430]));
    for (const [, minWidth, step] of steps) expect(Number(step)).toBe(Number(minWidth));
  });

  // Bajo lg un ícono del wireframe mide unos 17 px reales a 390: el área táctil se agranda sin mover el dibujo.
  it('tap-area da al menos 44 px reales de área táctil a cualquier escala', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/@utility tap-area \{ position: relative; &::after \{[^}]*--tap-size: max\(100%, calc\(44px \/ var\(--design-scale\)\)\);/);
  });

  // Los tramos de la barra de avance de Categorías van pegados: crecen solo en alto para no taparse entre sí.
  it('tap-area deja fijar el ancho del área con --tap-width y por defecto la hace cuadrada', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/@utility tap-area \{[^}]*width: var\(--tap-width, var\(--tap-size\)\);[^}]*height: var\(--tap-size\);/);
  });

  // El outline de foco no sirve en una caja recortada: el trazo sigue la forma con 3 px reales, blanco por dentro y negro por fuera.
  it('focus-stroke dibuja con drop-shadow un trazo de 3 px reales en los cuatro sentidos, primero blanco y después negro', () => {
    const css = compact(themeCss);
    expect(css).toMatch(/@utility focus-stroke \{ --stroke: calc\(3px \/ var\(--design-scale\)\);/);
    const filter = css.match(/@utility focus-stroke \{[^}]*filter: ([^;]*);/)?.[1] ?? '';
    const offsets = ['var(--stroke) 0', 'calc(-1 * var(--stroke)) 0', '0 var(--stroke)', '0 calc(-1 * var(--stroke))'];
    const expectedFilter = ['paper', 'ink'].flatMap((color) => offsets.map((offset) => `drop-shadow(${offset} 0 var(--color-${color}))`));
    expect(filter).toBe(expectedFilter.join(' '));
  });

  it('las colecciones móviles recortan el paralelogramo del SVG «01 · Home — MÓVIL»', () => {
    expect(compact(themeCss)).toContain('--clip-collection-card: polygon(0 0, 100% 31.067%, 100% 100%, 0 66.505%);');
  });

  it('solo el panel y sus pantallas de acceso llevan la marca que activa su escala', () => {
    const marked = sourceFiles.filter(({ source }) => /data-admin-panel/.test(source)).map(({ file }) => file);
    expect(marked.sort()).toEqual([path.join('features', 'admin', 'auth', 'AuthLayout.jsx'), path.join('features', 'admin', 'shell', 'AdminLayout.jsx')]);
  });

  it('solo la 404 lleva la marca de su escala', () => {
    const marked = sourceFiles.filter(({ source }) => /data-not-found/.test(source)).map(({ file }) => file);
    expect(marked).toEqual([path.join('components', 'layout', 'ErrorScreen.jsx')]);
  });
});
