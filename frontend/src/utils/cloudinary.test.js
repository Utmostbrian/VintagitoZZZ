import { describe, expect, it } from 'vitest';
import { imageSrcSet, imageUrl } from './cloudinary';

describe('imageUrl', () => {
  it('arma la URL de Cloudinary con la carpeta del entorno y el public_id relativo', () => {
    expect(imageUrl('products/fubu_solera1', { width: 400 })).toBe(
      'https://res.cloudinary.com/test-cloud/image/upload/f_auto,q_auto,c_limit,w_400/vintagitozzz/test/products/fubu_solera1',
    );
  });

  it('genera el srcset con los anchos w_400, w_800 y w_1200', () => {
    expect(imageSrcSet('site/conjunto-1')).toMatch(/w_400\/.* 400w, .*w_800\/.* 800w, .*w_1200\/.* 1200w$/);
  });

  it('deja intactos los recursos locales del equipo UI', () => {
    expect(imageUrl('/assets/brands/nike.webp')).toBe('/assets/brands/nike.webp');
    expect(imageSrcSet('/assets/brands/nike.webp')).toBeUndefined();
  });
});
