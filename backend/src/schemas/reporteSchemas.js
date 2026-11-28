import { z } from 'zod';

const REPORTES_VALIDOS = [
  'ventas',
  'ganancia',
  'inventario',
  'sell_through',
  'dias_hasta_venta',
  'antiguedad',
  'segmentos',
  'finanzas',
];

export const reporteParamsSchema = z.object({
  tipo: z.enum(REPORTES_VALIDOS, {
    error: 'Tipo de reporte desconocido',
  }),
});

export const reporteQuerySchema = z.object({
  desde: z.string().optional(),
  hasta: z.string().optional(),
  estilo: z.string().optional(),
  coleccion: z.string().optional(),
  tipo: z.string().optional(),
  agrupar: z.enum(['dia', 'semana', 'mes']).optional(),
  formato: z.string().optional(),
});

export const dashboardQuerySchema = z.object({
  desde: z.string({ error: 'Indica la fecha desde' }),
  hasta: z.string({ error: 'Indica la fecha hasta' }),
});
