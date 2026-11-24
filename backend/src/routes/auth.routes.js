import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { loginRateLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import {
  loginSchema,
  olvidePasswordSchema,
  verificarCodigoSchema,
  restablecerPasswordSchema
} from '../validators/index.js';

const router = Router();

router.post('/login', loginRateLimiter, validate({ body: loginSchema }), AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);

// Recuperación de contraseña (Wireframes: 0 · Inicio de sesión _ Olvidaste/Código/Cambia tu contraseña)
router.post('/olvide-password', loginRateLimiter, validate({ body: olvidePasswordSchema }), AuthController.olvidePassword);
router.post('/verificar-codigo', loginRateLimiter, validate({ body: verificarCodigoSchema }), AuthController.verificarCodigo);
router.post('/restablecer-password', loginRateLimiter, validate({ body: restablecerPasswordSchema }), AuthController.restablecerPassword);

export default router;
