import mongoose from 'mongoose';
import { EVENT_TYPES } from '../constants/index.js';

const eventSchema = new mongoose.Schema({
  tipo: {
    type: String,
    enum: EVENT_TYPES,
    required: true,
    index: true
  },
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    default: null
  },
  sesion: {
    type: String,
    default: null
  },
  filtros: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  utm: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  }
}, {
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'events'
});

// TTL de 400 días según TRD v1.4
eventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 400 * 24 * 60 * 60 });

export const Event = mongoose.model('Event', eventSchema);
