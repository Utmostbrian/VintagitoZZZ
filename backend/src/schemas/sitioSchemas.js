import { z } from 'zod';
import { requiredText } from './common.js';

export const cambiarImagenSchema = z.object({
  texto_alternativo: requiredText({ message: 'El texto alternativo es obligatorio', max: 300 }),
});
