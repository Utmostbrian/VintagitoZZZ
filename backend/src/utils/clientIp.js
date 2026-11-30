import { timingSafeEqual } from 'node:crypto';
import { PROXY_SECRET_HEADER } from '@vintagitozzz/database/constants';
import config from '../config/env.js';

function hasProxySecret(req) {
  if (!config.PROXY_SECRET) return false;
  const received = Buffer.from(req.get(PROXY_SECRET_HEADER) ?? '');
  const expected = Buffer.from(config.PROXY_SECRET);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

/**
 * IP del visitante. Una petición que pasó por la ruta /api/* de Vercel trae un salto más en X-Forwarded-For
 * (Vercel la reescribe con la IP del visitante y Render agrega la de Vercel); solo se confía en ese salto si
 * trae PROXY_SECRET, porque cualquiera puede llamar directo al Core API con una cabecera inventada.
 */
export function clientIp(req) {
  if (!hasProxySecret(req)) return req.ip;
  const forwardedFor = (req.get('x-forwarded-for') ?? '').split(',').map((address) => address.trim());
  return forwardedFor.at(-(config.TRUST_PROXY + 1)) || req.ip;
}
