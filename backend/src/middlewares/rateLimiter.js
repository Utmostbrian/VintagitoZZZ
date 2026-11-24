import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const rateLimitHandler = (mensaje, codigo = 'LIMITE_EXCEDIDO') => (req, res) => {
  res.status(429).json({
    error: {
      codigo,
      mensaje,
      detalles: {
        reintentar_en_minutos: 15
      }
    }
  });
};

/**
 * Limitador de intentos para inicio de sesión (RF-15, RNF-06):
 * 5 intentos en 15 minutos por IP / correo
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.LOGIN_MAX_INTENTOS,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Solo penaliza intentos fallidos
  handler: rateLimitHandler(
    'Demasiados intentos de acceso fallidos. Por seguridad, el acceso se ha bloqueado por 15 minutos.',
    'ACCESO_BLOQUEADO'
  )
});

/**
 * Limitador para creación de pedidos
 */
export const orderRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler('Límite de pedidos alcanzado. Por favor intente más tarde.')
});

/**
 * Limitador para registro de eventos analíticos
 */
export const eventRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler('Límite de registro de eventos alcanzado.')
});

/**
 * Limitador para el asistente de IA del panel
 */
export const assistantRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler('Límite de consultas al asistente de IA alcanzado.')
});
