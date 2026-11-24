import { useId } from 'react';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { ACCEPTED_IMAGE_TYPES } from '@/lib/imageUpload';

/**
 * Recuadro de foto con la franja «Subir imágenes» de los wireframes. Todo el recuadro es la
 * etiqueta del input, así se abre con clic, Enter o Espacio sobre el input enfocado.
 */
export function ImageUploadField({ label, source, alt, multiple = false, busy, onFiles, className = '', captionClassName = 'pr-1 pb-[18px] text-2xl font-medium' }) {
  const inputId = useId();
  return (
    <div className={`relative overflow-hidden bg-field ${className}`}>
      {source && <ResponsiveImage source={source} alt={alt} width={400} height={520} sizes="400px" className="size-full object-cover" />}
      <input
        id={inputId}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        multiple={multiple}
        disabled={busy}
        className="peer sr-only"
        onChange={(event) => {
          onFiles([...event.target.files]);
          event.target.value = '';
        }}
      />
      <label
        htmlFor={inputId}
        className={`absolute inset-x-0 bottom-0 flex min-h-24 cursor-pointer items-end justify-center bg-linear-to-t from-ink to-transparent text-paper ${captionClassName} peer-focus-visible:outline-3 peer-focus-visible:outline-paper peer-focus-visible:-outline-offset-4`}
      >
        {busy ? 'Subiendo…' : label}
      </label>
    </div>
  );
}
