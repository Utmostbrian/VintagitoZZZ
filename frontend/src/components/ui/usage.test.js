import { describe, expect, it } from 'vitest';

const sources = Object.entries(
  import.meta.glob('/src/**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true }),
).filter(([path]) => !/\.test\.jsx?$/.test(path));
const uiModules = sources.map(([path]) => path.match(/^\/src\/components\/ui\/(\w+)\.jsx?$/)?.[1]).filter(Boolean);

describe('components/ui', () => {
  // Cambio 7: una pieza que ninguna pantalla importa no pertenece a la interfaz.
  it.each(uiModules)('%s se importa desde otro módulo', (name) => {
    const importsModule = new RegExp(`from '[^']*/${name}'`);
    expect(sources.some(([, code]) => importsModule.test(code))).toBe(true);
  });
});
