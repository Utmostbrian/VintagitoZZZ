import { describe, expect, it } from 'vitest';
import { imageSrcSet, imageUrl } from './media';

describe('imageUrl', () => {
  it('arma la URL de Cloudinary con la carpeta del entorno y la clave relativa', () => {
    expect(imageUrl('products/fubu_solera1', { width: 480 })).toBe(
      'https://res.cloudinary.com/test-cloud/image/upload/f_auto,q_auto,c_limit,w_480/vintagitozzz/test/products/fubu_solera1',
    );
  });

  it('deja intactos los recursos locales del equipo UI', () => {
    expect(imageUrl('/assets/brands/nike.webp')).toBe('/assets/brands/nike.webp');
    expect(imageSrcSet('/assets/brands/nike.webp')).toBeUndefined();
  });
});
