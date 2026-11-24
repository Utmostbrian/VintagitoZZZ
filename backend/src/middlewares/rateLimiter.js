import rateLimit from 'express-rate-limit';

// Limitador estricto para rutas de autenticacion: 5 intentos por 15 min por email+IP
export const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  // Clave compuesta: email del body + IP
  keyGenerator: (req) => {
    const email = req.body?.email || 'desconocido';
    return `${req.ip}:${email}`;
  },
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        codigo: 'DEMASIADOS_INTENTOS',
        mensaje: 'Demasiados intentos de autenticacion. Intente de nuevo en 15 minutos',
      },
    });
  },
});

// Limitador para creacion de pedidos: 10 por minuto por IP
export const limitadorPedidos = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        codigo: 'DEMASIADOS_INTENTOS',
        mensaje: 'Demasiadas solicitudes de pedidos. Intente de nuevo en un minuto',
      },
    });
  },
});

// Limitador para creacion de eventos: 60 por minuto por IP
export const limitadorEventos = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        codigo: 'DEMASIADOS_INTENTOS',
        mensaje: 'Demasiadas solicitudes de eventos. Intente de nuevo en un minuto',
      },
    });
  },
});

// Limitador para asistente IA: 20 por minuto por usuario autenticado
export const limitadorAsistente = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.usuario?.id || req.ip,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        codigo: 'DEMASIADOS_INTENTOS',
        mensaje: 'Demasiadas solicitudes al asistente. Intente de nuevo en un minuto',
      },
    });
  },
});
