import pino from 'pino';
import config from './env.js';

const PRETTY_TRANSPORT = { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' } };

const logger = pino({
  level: config.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      'password_hash',
      'telefono',
      'nombre',
      'cliente.telefono',
      'cliente.nombre',
    ],
    censor: '[REDACTADO]',
  },
  transport: config.NODE_ENV === 'development' ? PRETTY_TRANSPORT : undefined,
});

export default logger;
