import rateLimit from 'express-rate-limit';

export const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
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
