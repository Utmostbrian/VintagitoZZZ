import { z } from 'zod';

export const reporteQuerySchema = z.object({
  tipo: z
    .string({ required_error: 'El tipo de reporte es obligatorio' })
    .min(1)
    .max(50),
  desde: z
    .string()
    .datetime({ offset: true })
    .optional(),
  hasta: z
    .string()
    .datetime({ offset: true })
    .optional(),
  formato: z
    .enum(['json', 'csv'])
    .default('json'),
});

export const importarVentasSchema = z.object({
  // La validacion del CSV se hace en el servicio; aqui solo metadata
  sobrescribir: z.boolean().optional().default(false),
});
