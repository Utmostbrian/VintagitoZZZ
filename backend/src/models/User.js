import mongoose from 'mongoose';
import { ROLES } from '../constants/index.js';

const userSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  password_hash: {
    type: String,
    required: true
  },
  rol: {
    type: String,
    enum: Object.values(ROLES),
    default: ROLES.CURADOR
  },
  activo: {
    type: Boolean,
    default: true
  },
  login_intentos_fallidos: {
    type: Number,
    default: 0
  },
  bloqueado_hasta: {
    type: Date,
    default: null
  },
  codigo_recuperacion_hash: {
    type: String,
    default: null
  },
  codigo_recuperacion_expira: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  collection: 'users'
});

export const User = mongoose.model('User', userSchema);
