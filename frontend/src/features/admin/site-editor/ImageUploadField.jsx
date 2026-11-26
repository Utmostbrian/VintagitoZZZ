import { useId } from 'react';
import { ACCEPTED_IMAGE_TYPES } from '@/lib/imageUpload';
import { useImagePicker } from './useImagePicker';

export function ImageProblem({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-sm">
      {message}
    </p>
  );
}

/** Campo de archivo para subir una imagen; `className` trae el tamaño y el radio de cada wireframe. */
export function ImageUploadField({ _file, _source, _alt, onSelect, inputRef, _className = '', _captionClassName = 'px-3 pt-6 pb-1.5 text-xl' }) {
  const { pick, message } = useImagePicker(onSelect);
  const errorId = useId();

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        onChange={pick}
        aria-label="Subir imagen"
        aria-describedby={message ? errorId : undefined}
        aria-invalid={message ? true : undefined}
        className="sr-only"
      />
      <ImageProblem id={errorId} message={message} />
    </div>
  );
}
