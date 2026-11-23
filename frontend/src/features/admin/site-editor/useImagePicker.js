import { useState } from 'react';
import { env } from '@/lib/env';
import { imageUploadProblem } from '@/lib/imageUpload';

const PROBLEM_MESSAGES = {
  type: 'Usa una imagen JPEG, PNG o WebP.',
  size: `La imagen supera ${env.uploadMaxMb} MB.`,
};

/**
 * Valida tipo y tamaño antes de aceptar el archivo, así una imagen que el backend rechazaría
 * (413/415) nunca se envía. Vacía el campo para que elegir el mismo archivo otra vez vuelva a avisar.
 */
export function useImagePicker(onSelect) {
  const [problem, setProblem] = useState(null);
  const pick = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    const issue = imageUploadProblem(selected);
    setProblem(issue);
    if (!issue) onSelect(selected);
  };
  return { pick, message: problem && PROBLEM_MESSAGES[problem] };
}
