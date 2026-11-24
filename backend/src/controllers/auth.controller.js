import { AuthService } from '../services/AuthService.js';
import { env } from '../config/env.js';

export class AuthController {
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { usuario, accessToken, refreshToken } = await AuthService.iniciarSesion(email, password);

      // Refresh token en cookie HttpOnly, Secure y SameSite (TRD Sección 5)
      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 días
      });

      res.status(200).json({
        usuario,
        accessToken
      });
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req, res, next) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      const { accessToken, refreshToken } = await AuthService.renovar(token);

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.status(200).json({
        accessToken
      });
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      const token = req.cookies?.refreshToken;
      await AuthService.cerrarSesion(token);

      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict'
      });

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  static async olvidePassword(req, res, next) {
    try {
      const { email } = req.body;
      const resultado = await AuthService.solicitarRecuperacion(email);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  static async verificarCodigo(req, res, next) {
    try {
      const { email, codigo } = req.body;
      const resultado = await AuthService.verificarCodigo(email, codigo);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }

  static async restablecerPassword(req, res, next) {
    try {
      const { email, codigo, nuevo_password } = req.body;
      const resultado = await AuthService.restablecerClave(email, codigo, nuevo_password);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }
}
