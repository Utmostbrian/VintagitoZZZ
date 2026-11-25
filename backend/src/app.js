import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import config from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { requestContext } from './middlewares/requestContext.js';
import { rejectNoSqlOperators } from './middlewares/validate.js';
import routes from './routes/index.js';
import { AppError } from './utils/AppError.js';

const JSON_BODY_LIMIT = '1mb';

// Sin cabecera Origin llegan curl, los health checks y las peticiones del mismo origen.
function allowConfiguredOrigin(origin, callback) {
  if (!origin || config.CORS_ORIGINS.includes(origin)) return callback(null, true);
  callback(new AppError(403, 'ORIGEN_NO_PERMITIDO', 'Origen no permitido'));
}

const app = express();

app.set('trust proxy', config.TRUST_PROXY);
app.use(requestContext);
app.use(helmet());
app.use(cors({ origin: allowConfiguredOrigin, credentials: true }));
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(cookieParser());
app.use('/api', rejectNoSqlOperators);
app.use(routes);
app.use((_req, _res, next) => next(AppError.notFound('La ruta no existe')));
app.use(errorHandler);

export default app;
