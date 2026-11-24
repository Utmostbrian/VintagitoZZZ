import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { Usuario } from '../models/index.js';

// Almacen en memoria de refresh tokens revocados
const tokensRevocados = new Set();

// Registro de intentos de login: clave = "correo|ip"
const intentosLogin = new Map();

const LOGIN_MAX_INTENTOS = parseInt(config.LOGIN_MAX_INTENTOS || '5', 10);
const VENTANA_INTENTOS_MS = 15 * 60 * 1000;

function limpiarIntentosExpirados() {
  const ahora = Date.now();
  for (const [clave, registro] of intentosLogin) {
    registro.intentos = registro.intentos.filter(t => ahora - t < VENTANA_INTENTOS_MS);
    if (registro.intentos.length === 0) {
      intentosLogin.delete(clave);
    }
  }
}

// Limpieza periodica cada 15 minutos
setInterval(limpiarIntentosExpirados, VENTANA_INTENTOS_MS);

function verificarLimiteIntentos(correo, ip) {
  const clave = `${correo}|${ip}`;
  const ahora = Date.now();
  const registro = intentosLogin.get(clave) || { intentos: [] };

  registro.intentos = registro.intentos.filter(t => ahora - t < VENTANA_INTENTOS_MS);

  if (registro.intentos.length >= LOGIN_MAX_INTENTOS) {
    throw new AppError('Demasiados intentos de inicio de sesion. Intente en 15 minutos.', 429);
  }
}

function registrarIntento(correo, ip) {
  const clave = `${correo}|${ip}`;
  const registro = intentosLogin.get(clave) || { intentos: [] };
  registro.intentos.push(Date.now());
  intentosLogin.set(clave, registro);
}

function limpiarIntentos(correo, ip) {
  const clave = `${correo}|${ip}`;
  intentosLogin.delete(clave);
}

function generarAccessToken(usuario) {
  return jwt.sign(
    { id: usuario._id, rol: usuario.rol, type: 'access' },
    config.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: config.JWT_ACCESS_TTL || '15m' }
  );
}

function generarRefreshToken(usuario) {
  return jwt.sign(
    { id: usuario._id, rol: usuario.rol, type: 'refresh' },
    config.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: config.JWT_REFRESH_TTL || '7d' }
  );
}

const AuthService = {
  async iniciarSesion(correo, clave, ip = '0.0.0.0') {
    verificarLimiteIntentos(correo, ip);

    const usuario = await Usuario.findOne({ correo }).select('+clave');
    if (!usuario) {
      registrarIntento(correo, ip);
      throw new AppError('Credenciales invalidas.', 401);
    }

    const claveValida = await argon2.verify(usuario.clave, clave);
    if (!claveValida) {
      registrarIntento(correo, ip);
      throw new AppError('Credenciales invalidas.', 401);
    }

    limpiarIntentos(correo, ip);

    const accessToken = generarAccessToken(usuario);
    const refreshToken = generarRefreshToken(usuario);

    return {
      accessToken,
      refreshToken,
      usuario: {
        id: usuario._id,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    };
  },

  async renovar(refreshToken) {
    if (tokensRevocados.has(refreshToken)) {
      throw new AppError('Token revocado.', 401);
    }

    let payload;
    try {
      payload = jwt.verify(refreshToken, config.JWT_SECRET, { algorithms: ['HS256'] });
    } catch (err) {
      throw new AppError('Refresh token invalido o expirado.', 401);
    }

    if (payload.type !== 'refresh') {
      throw new AppError('Tipo de token invalido.', 401);
    }

    // Rotacion: invalidar el refresh token anterior
    tokensRevocados.add(refreshToken);

    const usuario = await Usuario.findById(payload.id);
    if (!usuario) {
      throw new AppError('Usuario no encontrado.', 401);
    }

    const nuevoAccessToken = generarAccessToken(usuario);
    const nuevoRefreshToken = generarRefreshToken(usuario);

    return {
      accessToken: nuevoAccessToken,
      refreshToken: nuevoRefreshToken,
      usuario: {
        id: usuario._id,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    };
  },

  cerrarSesion(refreshToken) {
    tokensRevocados.add(refreshToken);
  },
};

export default AuthService;
