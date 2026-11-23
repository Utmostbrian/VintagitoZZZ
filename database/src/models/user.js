import { model, Schema } from 'mongoose';
import { ROLES } from '../lib/constants.js';
import { ObjectId, requiredString, schemaOptions } from './shared.js';

const userSchema = new Schema(
  {
    nombre: requiredString,
    email: { ...requiredString, lowercase: true },
    // Nunca sale en una consulta salvo que AuthService la pida con select('+password_hash').
    password_hash: { type: String, required: true, select: false },
    rol: { type: String, enum: ROLES, required: true },
    activo: { type: Boolean, default: true },
  },
  schemaOptions('users'),
);

/** Código de 6 dígitos de «Olvidaste tu contraseña» (docs/CAMBIOS_PRD_TRD.md, cambio 2). */
const passwordResetSchema = new Schema(
  {
    user_id: { type: ObjectId, ref: 'User', required: true },
    codigo_hash: { type: String, required: true },
    intentos: { type: Number, default: 0 },
    expira_en: { type: Date, required: true },
    usado_en: { type: Date, default: null },
  },
  schemaOptions('password_resets'),
);

/** Refresh token con rotación: un token usado o revocado responde 401 (TRD §4, /api/auth/refresh). */
const refreshTokenSchema = new Schema(
  {
    user_id: { type: ObjectId, ref: 'User', required: true },
    token_hash: { type: String, required: true },
    expira_en: { type: Date, required: true },
    revocado_en: { type: Date, default: null },
    reemplazado_por: { type: ObjectId, default: null },
  },
  schemaOptions('refresh_tokens'),
);

export const User = model('User', userSchema);
export const PasswordReset = model('PasswordReset', passwordResetSchema);
export const RefreshToken = model('RefreshToken', refreshTokenSchema);
