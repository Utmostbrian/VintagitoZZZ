import { imageSrcSet, imageUrl } from '@/utils/cloudinary';

/**
 * Imagen de Cloudinary con srcset, ancho y alto declarados (RNF-02, CLS) y carga diferida
 * salvo que sea la del primer pantallazo (`priority`).
 */
export function ResponsiveImage({ source, alt, width, height, sizes = '100vw', priority = false, className = '' }) {
  return (
    <img
      src={imageUrl(source, { width })}
      srcSet={imageSrcSet(source)}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
    />
  );
}
