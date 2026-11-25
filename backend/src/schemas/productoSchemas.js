import { z } from 'zod';
import { objectIdList } from './common.js';

export const disponibilidadSchema = z.object({
  ids: objectIdList({
    invalidMessage: 'ID de producto invalido',
    emptyMessage: 'Se requiere al menos un ID',
    max: 50,
  }),
});
