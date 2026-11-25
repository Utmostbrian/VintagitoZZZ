import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middlewares/auth.js';
import { authLimiter, loginLimiter } from '../middlewares/rateLimit.js';
import { validate } from '../middlewares/validate.js';
import {
  loginSchema,
  profileSchema,
  recoveryChangeSchema,
  recoveryRequestSchema,
  recoveryVerifySchema,
} from '../schemas/authSchemas.js';

const router = Router();

router.post('/login', authLimiter, loginLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.patch('/perfil', authenticate, validate(profileSchema), authController.updateProfile);

router.post('/recuperar', authLimiter, validate(recoveryRequestSchema), authController.requestRecoveryCode);
router.post('/recuperar/verificar', authLimiter, validate(recoveryVerifySchema), authController.verifyRecoveryCode);
router.post('/recuperar/cambiar', authLimiter, validate(recoveryChangeSchema), authController.changeRecoveredPassword);

export default router;
