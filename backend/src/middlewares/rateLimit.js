import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { clientIp } from '../utils/clientIp.js';
import { MINUTE_MS } from '../utils/time.js';

const clientIpKey = (req) => ipKeyGenerator(clientIp(req));

/** Limitador con la respuesta 429 del contrato; la clave por defecto es la IP del visitante. */
function createRateLimiter({
  windowMinutes, limit, code, message, keyGenerator = clientIpKey, skipSuccessfulRequests = false,
}) {
  return rateLimit({
    windowMs: windowMinutes * MINUTE_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests,
    keyGenerator,
    handler: (_req, _res, next) => next(new AppError(429, code, message)),
  });
}

const TOO_MANY_REQUESTS = { code: 'DEMASIADOS_INTENTOS', message: 'Demasiadas solicitudes. Intenta de nuevo en un momento' };

const normalizedEmail = (req) => String(req.body?.email ?? '').trim().toLowerCase();

// Por IP y correo: un atacante no bloquea la cuenta desde otra red y una red compartida no bloquea a todos.
export const loginLimiter = createRateLimiter({
  windowMinutes: config.LOGIN_BLOQUEO_MIN,
  limit: config.LOGIN_MAX_INTENTOS,
  code: 'ACCESO_BLOQUEADO',
  message: `El acceso está bloqueado por ${config.LOGIN_BLOQUEO_MIN} minutos`,
  keyGenerator: (req) => `${clientIpKey(req)}:${normalizedEmail(req)}`,
  skipSuccessfulRequests: true,
});

export const authLimiter = createRateLimiter({
  windowMinutes: config.LOGIN_BLOQUEO_MIN,
  limit: config.AUTH_RATE_LIMIT,
  ...TOO_MANY_REQUESTS,
});

export const ordersLimiter = createRateLimiter({
  windowMinutes: 1,
  limit: config.ORDERS_RATE_LIMIT_PER_MIN,
  ...TOO_MANY_REQUESTS,
});

export const eventsLimiter = createRateLimiter({
  windowMinutes: 1,
  limit: config.EVENTS_RATE_LIMIT_PER_MIN,
  ...TOO_MANY_REQUESTS,
});

export const assistantLimiter = createRateLimiter({
  windowMinutes: 1,
  limit: config.ASSISTANT_RATE_LIMIT_PER_MIN,
  keyGenerator: (req) => req.user.id,
  ...TOO_MANY_REQUESTS,
});
