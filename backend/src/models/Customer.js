import mongoose from 'mongoose';
import { CUSTOMER_SEGMENTS } from '../constants/index.js';

const customerSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  telefono: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  consentimiento: {
    aceptado: {
      type: Boolean,
      required: true
    },
    fecha: {
      type: Date,
      default: Date.now
    },
    version_aviso: {
      type: String,
      default: 'v1.0'
    }
  },
  origen_utm: {
    source: { type: String, default: null },
    medium: { type: String, default: null },
    campaign: { type: String, default: null }
  },
  notas: {
    type: String,
    default: ''
  },
  segmento: {
    type: String,
    enum: Object.values(CUSTOMER_SEGMENTS),
    default: CUSTOMER_SEGMENTS.NUEVO,
    index: true
  }
}, {
  timestamps: true,
  collection: 'customers'
});

export const Customer = mongoose.model('Customer', customerSchema);
