import { Router } from 'express';
import { EventController } from '../controllers/event.controller.js';
import { eventRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import { createEventSchema } from '../validators/index.js';

const router = Router();

router.post('/eventos', eventRateLimiter, validate({ body: createEventSchema }), EventController.registrarEvento);

export default router;
