import config from '../config/env.js';
import * as AuthService from '../services/AuthService.js';
import * as PasswordRecoveryService from '../services/PasswordRecoveryService.js';
import { DAY_MS } from '../utils/time.js';

const REFRESH_COOKIE = 'refresh_token';
// Solo viaja a /api/auth: el resto de la API nunca recibe el refresh token.
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  path: '/api/auth',
  sameSite: config.COOKIE_SAME_SITE,
  secure: config.COOKIE_SECURE,
};

const refreshTokenOf = (req) => req.cookies?.[REFRESH_COOKIE];

function setRefreshCookie(res, refreshToken) {
  const maxAge = config.REFRESH_TOKEN_TTL_DAYS * DAY_MS;
  res.cookie(REFRESH_COOKIE, refreshToken, { ...REFRESH_COOKIE_OPTIONS, maxAge });
}

function sendSession(res, { accessToken, refreshToken, user }) {
  setRefreshCookie(res, refreshToken);
  res.status(200).json({ access_token: accessToken, usuario: user });
}

export async function login(req, res) {
  sendSession(res, await AuthService.login(req.body));
}

export async function refresh(req, res) {
  sendSession(res, await AuthService.refresh(refreshTokenOf(req)));
}

export async function logout(req, res) {
  await AuthService.logout(refreshTokenOf(req));
  res.clearCookie(REFRESH_COOKIE, REFRESH_COOKIE_OPTIONS);
  res.status(204).end();
}

export async function updateProfile(req, res) {
  const { user, refreshToken } = await AuthService.updateProfile(req.user.id, req.body);
  if (refreshToken) setRefreshCookie(res, refreshToken);
  res.status(200).json(user);
}

// Responde 202 antes de buscar la cuenta: ni el cuerpo ni el tiempo de respuesta dicen si el correo existe.
export function requestRecoveryCode(req, res) {
  PasswordRecoveryService.requestCode(req.body.email)
    .catch((error) => req.log.error({ err: error }, 'No se pudo enviar el código de recuperación'));
  res.status(202).end();
}

export async function verifyRecoveryCode(req, res) {
  res.status(200).json(await PasswordRecoveryService.verifyCode(req.body));
}

export async function changeRecoveredPassword(req, res) {
  await PasswordRecoveryService.changePassword(req.body);
  res.status(204).end();
}
