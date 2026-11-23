import { useEffect, useMemo } from 'react';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';

/** Muestra el archivo elegido y aún sin subir; si no hay, la imagen ya publicada (`source`). */
export function DraftImage({ file, source, alt, width, height, sizes, className = '' }) {
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  if (previewUrl) return <img src={previewUrl} alt={alt} width={width} height={height} className={className} />;
  if (!source) return null;
  return <ResponsiveImage source={source} alt={alt} width={width} height={height} sizes={sizes} className={className} />;
}
