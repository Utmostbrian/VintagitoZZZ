import { useState } from 'react';
import { imageSrcSet, imageUrl } from '@/utils/cloudinary';

/**
 * Imagen de Cloudinary con srcset, ancho y alto declarados (RNF-02, CLS) y carga diferida
 * salvo que sea la del primer pantallazo (`priority`). Las diferidas aparecen con un fundido al terminar de
 * descargar en vez de pintarse a trozos; la del primer pantallazo se pinta sin esperar para no retrasar el LCP.
 */
export function ResponsiveImage({ source, alt, width, height, sizes = '100vw', priority = false, className = '', onError }) {
  const [settled, setSettled] = useState(false);
  const reveal = () => setSettled(true);
  const fadeClass = priority ? '' : settled ? 'animate-fade-in' : 'opacity-0';
  // Una prenda sin fotos no debe tumbar la página: queda un recuadro neutro del mismo tamaño.
  if (!source) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={{ aspectRatio: `${width} / ${height}` }}
        className={`${className} block bg-line`}
      />
    );
  }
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
      onLoad={reveal}
      onError={() => {
        reveal();
        onError?.();
      }}
      className={`${className} ${fadeClass}`}
    />
  );
}
