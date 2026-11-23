import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const sources = Object.entries(
  import.meta.glob('/src/**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true }),
).filter(([file]) => !/\.test\.jsx?$/.test(file));
const iconsDir = path.resolve(import.meta.dirname, '../../../public/assets/icons');

function literalIconNames(code) {
  const names = [];
  for (const [, quoted, expression] of code.matchAll(/<Icon\b[^>]*?\bname=(?:"([\w-]+)"|\{([^}]*)\})/g)) {
    if (quoted) names.push(quoted);
    else for (const [, name] of (expression ?? '').matchAll(/'([\w-]+)'/g)) names.push(name);
  }
  return names;
}

const usedIcons = [...new Set(sources.flatMap(([, code]) => literalIconNames(code)))].sort();

describe('Icon', () => {
  // jsdom no aplica mask-image: un SVG ausente solo se nota como botón en blanco en el navegador.
  it.each(usedIcons)('%s.svg existe en public/assets/icons', (name) => {
    expect(existsSync(path.join(iconsDir, `${name}.svg`))).toBe(true);
  });
});
