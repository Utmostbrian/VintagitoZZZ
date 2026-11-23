import { useId, useState } from 'react';
import { env } from '@/lib/env';
import { ACCEPTED_IMAGE_TYPES, imageUploadProblem } from '@/lib/imageUpload';
import { DraftImage } from './DraftImage';

const PROBLEM_MESSAGES = {
  type: 'Usa una imagen JPEG, PNG o WebP.',
  size: `La imagen supera ${env.uploadMaxMb} MB.`,
};

/**
 * Recuadro «Subir imagen» con vista previa. Valida tipo y tamaño antes de aceptar el archivo, así
 * una imagen que el backend rechazaría (413/415) nunca se envía.
 */
export function ImageUploadField({ file, source, alt, onSelect, className = '' }) {
  const [problem, setProblem] = useState(null);
  const errorId = useId();

  const handleChange = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    const issue = imageUploadProblem(selected);
    setProblem(issue);
    if (!issue) onSelect(selected);
  };

  return (
    <div>
      <label
        className={`relative flex cursor-pointer items-end justify-center overflow-hidden rounded-(--radius-card) bg-linear-to-b from-paper to-ink focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${className}`}
      >
        <DraftImage file={file} source={source} alt={alt} width={420} height={160} sizes="420px" className="absolute inset-0 size-full object-cover" />
        <span className="relative w-full bg-linear-to-t from-ink/70 to-transparent px-3 pt-6 pb-3 text-center text-paper">Subir imagen</span>
        <input
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          onChange={handleChange}
          aria-describedby={problem ? errorId : undefined}
          aria-invalid={problem ? true : undefined}
          className="sr-only"
        />
      </label>
      {problem && (
        <p id={errorId} role="alert" className="mt-2 text-sm">
          {PROBLEM_MESSAGES[problem]}
        </p>
      )}
    </div>
  );
}
