import { MAX_TRACKING_FIELD_LENGTH } from '@vintagitozzz/database';
import { z } from 'zod';

export const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export const objectId = (message) => z.string().regex(OBJECT_ID_PATTERN, message);

export const objectIdList = ({ invalidMessage, emptyMessage, max }) =>
  z.array(objectId(invalidMessage)).min(1, emptyMessage).max(max);

export const requiredText = ({ message, max }) =>
  z.string({ error: message }).trim().min(1, message).max(max);

export const utmSchema = z.object({
  source: z.string().trim().max(MAX_TRACKING_FIELD_LENGTH).optional(),
  medium: z.string().trim().max(MAX_TRACKING_FIELD_LENGTH).optional(),
  campaign: z.string().trim().max(MAX_TRACKING_FIELD_LENGTH).optional(),
});
