import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { requestIdMiddleware } from './middlewares/requestId.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { handleMulterError } from './middlewares/upload.js';
import { NotFoundError } from './errors/index.js';

// Importar rutas
import authRoutes from './routes/auth.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import orderRoutes from './routes/order.routes.js';
import siteRoutes from './routes/site.routes.js';
import eventRoutes from './routes/event.routes.js';
import adminRoutes from './routes/admin.routes.js';
import healthRoutes from './routes/health.routes.js';

const app = express();

// Configuración de confianza de proxy para Render / Vercel
app.set('trust proxy', 1);

// Middlewares de seguridad y cabeceras
app.use(helmet());

// CORS con lista blanca por entorno (TRD Sección 5)
const allowedOrigins = env.CORS_ORIGINS.split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, callback) => {
    // Permitir peticiones sin origin (como apps móviles, curl, o health checks de Render)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origen CORS no permitido: ${origin}`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id']
}));

// Parsing de peticiones
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Request ID y Logger estructurado Pino (TRD Sección 8)
app.use(requestIdMiddleware);
if (env.NODE_ENV !== 'test') {
  app.use(pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === '/health'
    }
  }));
}

// Rutas de salud y monitoreo
app.use('/', healthRoutes);

// Rutas de la API (Convención TRD: /api/...)
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', orderRoutes);
app.use('/api', siteRoutes);
app.use('/api', eventRoutes);
app.use('/api', adminRoutes);

// Manejo de rutas inexistentes (404)
app.use((req, res, next) => {
  next(new NotFoundError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
});

// Manejo de errores de Multer (413 / 415)
app.use(handleMulterError);

// Manejador centralizado de errores
app.use(errorHandler);

export default app;
