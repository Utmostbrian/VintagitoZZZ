import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import catalogSeed from '@seed/catalog.json';
import siteSeed from '@seed/site.json';

const publicDir = path.resolve(import.meta.dirname, '../../../public');
const collectionOf = (styleSlug) => catalogSeed.estilos.find((style) => style.slug === styleSlug).colecciones[0];

// Las colecciones con tarjeta en la portada son las que tienen wireframe «Colección …» con foto en el banner.
describe('foto del banner de cada colección en seed/catalog.json', () => {
  it.each(siteSeed.colecciones_portada.map((card) => card.estilo))('%s trae su portada y el archivo existe', (styleSlug) => {
    const { portada } = collectionOf(styleSlug);
    expect(portada).toMatch(/^\/assets\/collections\/[a-z0-9-]+\.webp$/);
    expect(existsSync(path.join(publicDir, portada))).toBe(true);
  });
});
