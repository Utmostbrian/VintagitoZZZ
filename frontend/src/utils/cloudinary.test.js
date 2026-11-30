import { describe, expect, it } from 'vitest';
import { imageSrcSet, imageUrl, publicImageUrl } from './cloudinary';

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

describe('publicImageUrl', () => {
  it('da la URL absoluta de Cloudinary, con o sin transformación', () => {
    expect(publicImageUrl('products/fubu_solera1')).toBe(
      'https://res.cloudinary.com/test-cloud/image/upload/vintagitozzz/test/products/fubu_solera1',
    );
    expect(publicImageUrl('site/conjunto-1', 'w_1200,h_630,c_fill')).toBe(
      'https://res.cloudinary.com/test-cloud/image/upload/w_1200,h_630,c_fill/vintagitozzz/test/site/conjunto-1',
    );
  });

  it('completa con el dominio del sitio los recursos locales y respeta una URL absoluta', () => {
    expect(publicImageUrl('/assets/brands/nike.webp')).toBe('https://example.test/assets/brands/nike.webp');
    expect(publicImageUrl('https://cdn.example.test/foto.webp')).toBe('https://cdn.example.test/foto.webp');
  });
});
