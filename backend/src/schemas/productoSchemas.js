import {
  MAX_PRODUCT_IDS_PER_REQUEST,
  MAX_PRODUCT_TITLE_LENGTH,
  PRODUCT_CONDITION_MESSAGE,
  PRODUCT_CONDITION_RANGE,
  PRODUCT_PAGE_SIZE,
  PUBLICATION_STATES,
  STOCK_STATES,
} from '@vintagitozzz/database';
import { z } from 'zod';

// La reserva solo nace de un pedido web: a mano, la prenda pasa entre disponible y vendida (Agotado).
// `estado_actual` es el que vio el admin: si otro lo cambió mientras tanto, su elección ya no aplica.
export const cambiarEstadoStockSchema = z.object({
  estado_stock: z.enum(STOCK_STATES.filter((state) => state !== 'reservada'), { error: 'Elige Disponible o Agotado' }),
  estado_actual: z.enum(STOCK_STATES, { error: 'Falta el estado actual de la prenda' }),
});

export const disponibilidadSchema = z.object({
  ids: z.array(z.string().trim().min(1, 'ID no puede estar vacío')).min(1, 'Se requiere al menos un ID').max(MAX_PRODUCT_IDS_PER_REQUEST),
});

// Sin valores por defecto: en zod 4 un default dentro de .partial() igual se aplica, y una edición parcial devolvía la
// prenda a borrador.
const productFields = z.object({
  titulo: z.string({ error: 'El nombre es obligatorio' }).trim().min(1, 'El nombre es obligatorio').max(MAX_PRODUCT_TITLE_LENGTH),
  tipo_id: z.string({ error: 'Elige una categoría' }).trim().min(1, 'Elige una categoría'),
  coleccion_id: z.string({ error: 'Elige una colección' }).trim().min(1, 'Elige una colección'),
  precio: z.coerce.number({ error: 'El precio debe ser un número' }).positive('El precio debe ser mayor a cero'),
  costo: z.coerce.number().min(0, 'El costo no puede ser negativo').nullable().optional(),
  condicion: z.coerce.number().int()
    .min(PRODUCT_CONDITION_RANGE.min, PRODUCT_CONDITION_MESSAGE)
    .max(PRODUCT_CONDITION_RANGE.max, PRODUCT_CONDITION_MESSAGE)
    .nullable()
    .optional(),
  detalles_uso: z.string().trim().nullable().optional(),
  talla_etiqueta: z.string().trim().nullable().optional(),
  medidas_cm: z.record(z.string(), z.any()).nullable().optional(),
  descripcion: z.string().trim().nullable().optional(),
  estado_publicacion: z.enum(PUBLICATION_STATES, {
    error: 'Estado de publicación inválido',
  }).optional(),
  publicar_en: z.union([z.string().datetime(), z.date(), z.string().trim()]).nullable().optional(),
  destacado: z.object({
    desde: z.union([z.string(), z.date()]).optional(),
    hasta: z.union([z.string(), z.date()]).optional(),
    orden: z.number().int().optional(),
  }).nullable().optional(),
  imagenes: z.array(z.string().trim()).optional(),
  sku: z.string().trim().optional(),
});

export const crearProductoSchema = productFields.extend({
  estado_publicacion: productFields.shape.estado_publicacion.default('borrador'),
  imagenes: productFields.shape.imagenes.default([]),
});

export const editarProductoSchema = productFields.partial();

export const listarProductosQuerySchema = z.object({
  estilo: z.string().optional(),
  coleccion: z.string().optional(),
  tipo: z.string().optional(),
  talla: z.string().optional(),
  estado: z.string().optional(),
  precio_min: z.coerce.number().min(0).optional(),
  precio_max: z.coerce.number().min(0).optional(),
  q: z.string().optional(),
  orden: z.enum(['recientes', 'precio_asc', 'precio_desc']).optional(),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().positive().max(PRODUCT_PAGE_SIZE.max).optional(),
});
