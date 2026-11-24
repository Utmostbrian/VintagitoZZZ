import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const stylesDir = import.meta.dirname;
const srcDir = path.resolve(stylesDir, '..');
const themeCss = readFileSync(path.join(stylesDir, 'theme.css'), 'utf8').replace(/\s+/g, ' ');
// El carrusel de favoritas lleva su propio tiempo y curva medidos (FEATURED_TRANSITION_MS): queda fuera.
const OWN_TIMING_FILES = ['features/landing/FeaturedGrid.jsx'];

// Cualquier valor de Tailwind: duration-300, duration-[…], duration-(--x), ease-in-out, ease-(--x). No toca --ease-out.
const TIMING_CLASS = /(?<![\w-])(duration|ease)-[\w([]/;

const sources = readdirSync(srcDir, { recursive: true })
  .filter((file) => /\.jsx?$/.test(file) && !/\.test\.jsx?$/.test(file))
  .map((file) => ({ file, source: readFileSync(path.join(srcDir, file), 'utf8') }));
const componentSources = sources.filter(({ file }) => !OWN_TIMING_FILES.includes(file));

// jsdom no aplica CSS: estas reglas son el contrato; la medición de cada transición en Chromium va en el PR.
describe('movimiento suave', () => {
  it('la duración y la curva de toda transición salen de un solo token del tema', () => {
    expect(themeCss).toMatch(/--default-transition-duration: 200ms;/);
    expect(themeCss).toMatch(/--default-transition-timing-function: var\(--ease-out\);/);
    expect(themeCss).toMatch(/--animate-fade-in: fade-in var\(--default-transition-duration\) var\(--default-transition-timing-function\);/);
  });

  it('la entrada de página solo cambia la opacidad: no mueve el layout', () => {
    const keyframes = themeCss.match(/@keyframes fade-in \{ (.*?\}) \}/)?.[1];
    expect(keyframes).toBe('from { opacity: 0; }');
  });

  it('enlaces, botones y pestañas cambian de color con el token; el anillo de foco no espera', () => {
    const interactive = themeCss.match(/:where\(a\[href\], button, summary, \[role='button'\], \[role='tab'\]\) \{([^}]*)\}/)?.[1];
    expect(interactive).toMatch(/transition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow;/);
    expect(interactive).toMatch(/transition-duration: var\(--default-transition-duration\);/);
    expect(interactive).toMatch(/transition-timing-function: var\(--default-transition-timing-function\);/);
  });

  it('ningún componente fija su propia duración o curva', () => {
    const offenders = componentSources.filter(({ source }) => TIMING_CLASS.test(source));
    expect(offenders.map(({ file }) => file)).toEqual([]);
  });

  it('la excepción del carrusel sigue haciendo falta: el detector reconoce su tiempo propio', () => {
    const exempt = sources.filter(({ file }) => OWN_TIMING_FILES.includes(file));
    expect(exempt.map(({ file }) => file)).toEqual(OWN_TIMING_FILES);
    exempt.forEach(({ source }) => expect(source).toMatch(TIMING_CLASS));
  });

  it('con prefers-reduced-motion toda animación y transición dura 0,01 ms: no hay movimiento', () => {
    const reduced = themeCss.match(/@media \(prefers-reduced-motion: reduce\) \{ \*, \*::before, \*::after \{([^}]*)\}/)?.[1];
    expect(reduced).toMatch(/animation-duration: 0\.01ms !important;/);
    expect(reduced).toMatch(/transition-duration: 0\.01ms !important;/);
  });
});
