import { z } from 'zod';
import { requiredText } from './common.js';

export const asistenteSchema = z.object({
  mensaje: requiredText({ message: 'El mensaje es obligatorio y admite hasta 500 caracteres', max: 500 }),
});
