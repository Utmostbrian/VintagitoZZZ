import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { orderRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import { createOrderSchema } from '../validators/index.js';

const router = Router();

router.post('/pedidos', orderRateLimiter, validate({ body: createOrderSchema }), OrderController.crearPedido);

export default router;
