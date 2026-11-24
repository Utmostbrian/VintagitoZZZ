import { Router } from 'express';
import { isDbConnected } from '../config/database.js';

const router = Router();

router.get('/health', (req, res) => {
  const dbOk = isDbConnected();
  const status = dbOk ? 200 : 503;

  res.status(status).json({
    status: dbOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    servicios: {
      api: 'up',
      base_datos_mongodb: dbOk ? 'connected' : 'disconnected'
    }
  });
});

export default router;
