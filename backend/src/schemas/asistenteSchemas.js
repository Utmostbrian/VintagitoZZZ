import {
  MAX_ASSISTANT_HISTORY_TEXT_LENGTH, MAX_ASSISTANT_HISTORY_TURNS, MAX_ASSISTANT_MESSAGE_LENGTH,
} from '@vintagitozzz/database';
import { z } from 'zod';
import { requiredText } from './common.js';

// Las respuestas largas del asistente se recortan en vez de rechazar la pregunta: el historial solo da contexto.
const historyTurn = z.object({
  autor: z.enum(['usuario', 'asistente']),
  texto: z.string().trim().min(1).transform((texto) => texto.slice(0, MAX_ASSISTANT_HISTORY_TEXT_LENGTH)),
});

export const asistenteSchema = z.object({
  mensaje: requiredText({ message: 'Escribe una pregunta para el asistente', max: MAX_ASSISTANT_MESSAGE_LENGTH }),
  historial: z.array(historyTurn).max(MAX_ASSISTANT_HISTORY_TURNS).default([]),
});
