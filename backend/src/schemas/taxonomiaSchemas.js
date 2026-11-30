import { MAX_TAXONOMY_NAME_LENGTH } from '@vintagitozzz/database';
import { z } from 'zod';
import { OBJECT_ID_PATTERN } from './common.js';

export const crearEstiloSchema = z.object({
  nombre: z.string({ error: 'El nombre es requerido' }).trim().min(1, 'El nombre es requerido').max(MAX_TAXONOMY_NAME_LENGTH),
  descripcion: z.string().trim().optional().default(''),
  activo: z.boolean().optional().default(true),
  slug: z.string().trim().optional(),
});

export const editarEstiloSchema = crearEstiloSchema.partial();

export const crearColeccionSchema = z.object({
  nombre: z.string({ error: 'El nombre es requerido' }).trim().min(1, 'El nombre es requerido').max(MAX_TAXONOMY_NAME_LENGTH),
  estilo_id: z.string({ error: 'El estilo es requerido' }).regex(OBJECT_ID_PATTERN, 'ID de estilo inválido'),
  descripcion: z.string().trim().optional().default(''),
  activo: z.boolean().optional().default(true),
  portada_cloudinary_id: z.string().trim().nullable().optional(),
  slug: z.string().trim().optional(),
});

export const editarColeccionSchema = crearColeccionSchema.partial();

export const crearTipoSchema = z.object({
  nombre: z.string({ error: 'El nombre es requerido' }).trim().min(1, 'El nombre es requerido').max(MAX_TAXONOMY_NAME_LENGTH),
  slug: z.string().trim().optional(),
});

export const editarTipoSchema = crearTipoSchema.partial();
