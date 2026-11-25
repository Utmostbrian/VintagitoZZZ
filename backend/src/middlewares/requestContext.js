import { randomUUID } from 'node:crypto';
import logger from '../config/logger.js';

/** Asigna un id a cada petición, lo devuelve en X-Request-Id y registra el resultado al terminar. */
export function requestContext(req, res, next) {
  const startedAt = performance.now();
  req.id = randomUUID();
  req.log = logger.child({ req_id: req.id });
  res.setHeader('X-Request-Id', req.id);
  res.on('finish', () => {
    const durationMs = Math.round(performance.now() - startedAt);
    req.log.info({ metodo: req.method, url: req.originalUrl, estado: res.statusCode, duracion_ms: durationMs }, 'Petición completada');
  });
  next();
}
