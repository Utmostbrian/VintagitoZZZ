import { AuthService } from '../services/index.js';

export async function login(req, res, next) {
  try {
    const { email, password, clave } = req.body;
    const credencialClave = password || clave;
    const ip = req.ip || req.connection.remoteAddress;

    const resultado = await AuthService.iniciarSesion(email, credencialClave, ip);

    // Cookie segura para refresh token (HttpOnly, Secure, SameSite)
    res.cookie('refreshToken', resultado.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
    });

    res.status(200).json({
      access_token: resultado.accessToken,
      usuario: resultado.usuario,
    });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const tokenCookie = req.cookies?.refreshToken;
    if (!tokenCookie) {
      return res.status(401).json({
        error: { codigo: 'NO_AUTENTICADO', mensaje: 'Refresh token no proporcionado' },
      });
    }

    const resultado = await AuthService.renovar(tokenCookie);

    res.cookie('refreshToken', resultado.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      access_token: resultado.accessToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const tokenCookie = req.cookies?.refreshToken;
    if (tokenCookie) {
      await AuthService.cerrarSesion(tokenCookie);
    }

    res.clearCookie('refreshToken');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
