import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { limitadorAuth } from '../middlewares/rateLimiter.js';
import { validar } from '../middlewares/validate.js';
import { loginSchema } from '../schemas/authSchemas.js';

const router = Router();

router.post('/login', limitadorAuth, validar(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

export default router;
