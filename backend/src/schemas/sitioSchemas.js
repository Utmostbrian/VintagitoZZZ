import { MAX_ALT_TEXT_LENGTH } from '@vintagitozzz/database';
import { z } from 'zod';
import { requiredText } from './common.js';

export const cambiarImagenSchema = z.object({
  texto_alternativo: requiredText({ message: 'El texto alternativo es obligatorio', max: MAX_ALT_TEXT_LENGTH }),
});
