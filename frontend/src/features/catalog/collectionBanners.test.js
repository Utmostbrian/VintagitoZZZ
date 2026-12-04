import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import catalogSeed from '@seed/catalog.json';
import siteSeed from '@seed/site.json';

const publicDir = path.resolve(import.meta.dirname, '../../../public');
const ASSET_BANNER = /^\/assets\/collections\/[a-z0-9-]+\.webp$/;
const bannerOf = (styleSlug) => catalogSeed.estilos.find((style) => style.slug === styleSlug).colecciones[0].portada;
const coverStyles = siteSeed.colecciones_portada.map((card) => card.estilo);
const isAssetBanner = (styleSlug) => ASSET_BANNER.test(bannerOf(styleSlug) ?? '');
const photosOfStyle = (styleSlug) => catalogSeed.productos.filter((product) => product.estilo === styleSlug).flatMap((product) => product.imagenes);

// Las colecciones con tarjeta en la portada tienen foto en el banner. Las que tienen wireframe «Colección …» usan el
// archivo que el equipo UI sacó de él; las que no lo tienen (Y2K), una foto real de una de sus prendas.
describe('foto del banner de cada colección en seed/catalog.json', () => {
  it.each(coverStyles.filter(isAssetBanner))('el archivo del banner de %s existe', (styleSlug) => {
    expect(existsSync(path.join(publicDir, bannerOf(styleSlug)))).toBe(true);
  });

  it.each(coverStyles.filter((styleSlug) => !isAssetBanner(styleSlug)))('el banner de %s es la foto de una de sus prendas', (styleSlug) => {
    expect(photosOfStyle(styleSlug)).toContain(bannerOf(styleSlug));
  });
});
