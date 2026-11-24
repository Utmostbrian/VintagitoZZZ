import { useId } from 'react';
import { ACCEPTED_IMAGE_TYPES } from '@/lib/imageUpload';
import { DraftImage } from './DraftImage';
import { useImagePicker } from './useImagePicker';

export function ImageProblem({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-sm">
      {message}
    </p>
  );
}

/** Recuadro «Subir imagen» con vista previa; `className` trae el tamaño y el radio de cada wireframe. */
export function ImageUploadField({ file, source, alt, onSelect, inputRef, className = '', captionClassName = 'px-3 pt-6 pb-1.5 text-xl' }) {
  const { pick, message } = useImagePicker(onSelect);
  const errorId = useId();

  return (
    <div>
      <label
        className={`relative flex cursor-pointer items-end justify-center overflow-hidden bg-linear-to-b from-paper to-ink focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${className}`}
      >
        <DraftImage file={file} source={source} alt={alt} width={420} height={160} sizes="420px" className="absolute inset-0 size-full object-cover" />
        <span className={`relative w-full bg-linear-to-t from-ink/70 to-transparent text-center text-paper ${captionClassName}`}>Subir imagen</span>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          onChange={pick}
          aria-describedby={message ? errorId : undefined}
          aria-invalid={message ? true : undefined}
          className="sr-only"
        />
      </label>
      <ImageProblem id={errorId} message={message} />
    </div>
  );
}
