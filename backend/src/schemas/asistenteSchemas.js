import { z } from 'zod';
import { requiredText } from './common.js';

export const asistenteSchema = z.object({
  mensaje: requiredText({ message: 'Escribe una pregunta para el asistente', max: 500 }),
});
