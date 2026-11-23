import { useEffect, useRef } from 'react';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

/** Muestra el archivo elegido y aún sin subir; si no hay, la imagen ya publicada (`source`). */
export function DraftImage({ file, source, alt, width, height, sizes, className = '' }) {
  const preview = useRef(null);
  // Crear y revocar en el mismo efecto: el remontaje de StrictMode vuelve a crear la URL que revocó.
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    preview.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (file) return <img ref={preview} alt={alt} width={width} height={height} className={className} />;
  if (!source) return null;
  return <ResponsiveImage source={source} alt={alt} width={width} height={height} sizes={sizes} className={className} />;
}
