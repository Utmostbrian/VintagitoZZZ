import crypto from 'crypto';
import { User, RefreshToken } from '../models/index.js';
import { hashPassword, comparePassword, hashToken } from '../utils/password.js';
import { signAccessToken, signRefreshToken, verifyToken } from '../utils/jwt.js';
import { UnauthorizedError, TooManyRequestsError } from '../errors/index.js';
import { env } from '../config/env.js';

export class AuthService {
  /**
   * Inicia sesión verificando credenciales y controlando intentos fallidos (RF-15, RNF-06)
   */
  static async iniciarSesion(correo, clave) {
    const user = await User.findOne({ email: correo.toLowerCase().trim() });

    // Verificar si la cuenta se encuentra bloqueada por intentos fallidos
    if (user && user.bloqueado_hasta && user.bloqueado_hasta > new Date()) {
      const minutosRestantes = Math.ceil((user.bloqueado_hasta - new Date()) / (60 * 1000));
      throw new TooManyRequestsError(`Acceso bloqueado por ${minutosRestantes} minutos debido a múltiples intentos fallidos`);
    }

    // Mensaje unificado para evitar enumeración de usuarios
    const ERROR_CREDENCIALES = 'Correo o contraseña incorrectos';

    if (!user || !user.activo) {
      throw new UnauthorizedError(ERROR_CREDENCIALES);
    }

    const passwordValida = await comparePassword(clave, user.password_hash);
    if (!passwordValida) {
      // Incrementar contador de intentos fallidos
      user.login_intentos_fallidos += 1;
      if (user.login_intentos_fallidos >= env.LOGIN_MAX_INTENTOS) {
        user.bloqueado_hasta = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
        user.login_intentos_fallidos = 0; // Se resetea para el próximo ciclo
      }
      await user.save();

      if (user.bloqueado_hasta) {
        throw new TooManyRequestsError('Demasiados intentos fallidos. Acceso bloqueado por 15 minutos');
      }

      throw new UnauthorizedError(ERROR_CREDENCIALES);
    }

    // Resetear contador de fallos tras inicio exitoso
    if (user.login_intentos_fallidos > 0 || user.bloqueado_hasta) {
      user.login_intentos_fallidos = 0;
      user.bloqueado_hasta = null;
      await user.save();
    }

    const payload = { id: user._id, email: user.email, rol: user.rol, nombre: user.nombre };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ id: user._id });

    // Guardar hash del refresh token para rotación segura
    const tokenHash = hashToken(refreshToken);
    const expira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días

    await RefreshToken.create({
      user_id: user._id,
      token_hash: tokenHash,
      expira
    });

    return {
      usuario: {
        id: user._id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol
      },
      accessToken,
      refreshToken
    };
  }

  /**
   * Rota el refresh token y emite un nuevo par de tokens
   */
  static async renovar(tokenOriginal) {
    if (!tokenOriginal) {
      throw new UnauthorizedError('Refresh token no provisto');
    }

    const decoded = verifyToken(tokenOriginal);
    const tokenHash = hashToken(tokenOriginal);

    const tokenDoc = await RefreshToken.findOne({ token_hash: tokenHash, revocado: false });
    if (!tokenDoc || tokenDoc.expira < new Date()) {
      throw new UnauthorizedError('Refresh token vencido o ya utilizado');
    }

    // Rotación: revocar el token usado inmediatamente
    tokenDoc.revocado = true;
    await tokenDoc.save();

    const user = await User.findById(decoded.id);
    if (!user || !user.activo) {
      throw new UnauthorizedError('Usuario inactivo o no encontrado');
    }

    const payload = { id: user._id, email: user.email, rol: user.rol, nombre: user.nombre };
    const nuevoAccessToken = signAccessToken(payload);
    const nuevoRefreshToken = signRefreshToken({ id: user._id });

    const nuevoHash = hashToken(nuevoRefreshToken);
    const nuevaExpira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await RefreshToken.create({
      user_id: user._id,
      token_hash: nuevoHash,
      expira: nuevaExpira
    });

    return {
      accessToken: nuevoAccessToken,
      refreshToken: nuevoRefreshToken
    };
  }

  /**
   * Invalida el refresh token (cierre de sesión)
   */
  static async cerrarSesion(tokenOriginal) {
    if (!tokenOriginal) return;
    try {
      const tokenHash = hashToken(tokenOriginal);
      await RefreshToken.updateOne({ token_hash: tokenHash }, { $set: { revocado: true } });
    } catch {
      // Si falla, no bloquea el logout
    }
  }

  /**
   * Solicita código de recuperación de contraseña (Wireframe: Olvidaste tu contraseña)
   */
  static async solicitarRecuperacion(email) {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.activo) {
      return { mensaje: 'Si el correo está registrado, se ha enviado un código de verificación de 6 dígitos', expira_en_minutos: 15 };
    }

    const codigo = Math.floor(100000 + Math.random() * 900000).toString();
    const codigoHash = hashToken(codigo);

    user.codigo_recuperacion_hash = codigoHash;
    user.codigo_recuperacion_expira = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos
    await user.save();

    const esDev = env.NODE_ENV === 'development';
    return {
      mensaje: 'Código de verificación generado con éxito',
      expira_en_minutos: 15,
      codigo_dev: esDev ? codigo : undefined
    };
  }

  /**
   * Verifica el código de 6 dígitos (Wireframe: Código de verificación)
   */
  static async verificarCodigo(email, codigo) {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.codigo_recuperacion_hash || !user.codigo_recuperacion_expira) {
      throw new UnauthorizedError('Código de verificación inválido o no solicitado');
    }

    if (user.codigo_recuperacion_expira < new Date()) {
      throw new UnauthorizedError('El código de verificación ha expirado. Solicite uno nuevo');
    }

    const codigoHash = hashToken(codigo.trim());
    if (codigoHash !== user.codigo_recuperacion_hash) {
      throw new UnauthorizedError('Código de verificación incorrecto');
    }

    return { valido: true, email: user.email };
  }

  /**
   * Restablece la contraseña tras validar el código (Wireframe: Cambia tu contraseña)
   */
  static async restablecerClave(email, codigo, nuevaClave) {
    await this.verificarCodigo(email, codigo);

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    user.password_hash = await hashPassword(nuevaClave);
    user.codigo_recuperacion_hash = null;
    user.codigo_recuperacion_expira = null;
    user.login_intentos_fallidos = 0;
    user.bloqueado_hasta = null;
    await user.save();

    // Revocar todas las sesiones activas del usuario por seguridad
    await RefreshToken.updateMany({ user_id: user._id }, { $set: { revocado: true } });

    return { mensaje: 'Contraseña actualizada exitosamente. Ya puede iniciar sesión' };
  }
}
