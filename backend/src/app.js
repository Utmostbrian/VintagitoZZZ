import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import config from './config/env.js';
import logger from './config/logger.js';
import { requestId } from './middlewares/requestId.js';
import { errorHandler } from './middlewares/errorHandler.js';
import routes from './routes/index.js';

const app = express();

app.use(helmet());

const origenesPermitidos = config.CORS_ORIGINS.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin origen (como Postman o curl) o en la lista blanca
      if (!origin || origenesPermitidos.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('No permitido por politica de CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use(requestId);

app.use((req, res, next) => {
  const inicio = Date.now();
  req.log = logger.child({ req_id: req.id });

  res.on('finish', () => {
    const duracion = Date.now() - inicio;
    req.log.info(
      {
        metodo: req.method,
        url: req.originalUrl,
        estado: res.statusCode,
        duracion_ms: duracion,
      },
      'Peticion completada'
    );
  });

  next();
});

app.use(routes);

app.use((req, res) => {
  res.status(404).json({
    error: {
      codigo: 'RUTA_NO_ENCONTRADA',
      mensaje: `La ruta ${req.method} ${req.originalUrl} no existe en el servidor`,
    },
  });
});

app.use(errorHandler);

export default app;
