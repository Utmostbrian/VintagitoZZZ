import mongoose from 'mongoose';
import { DOCUMENT_TYPES } from '../constants/index.js';

const documentSchema = new mongoose.Schema({
  tipo: {
    type: String,
    enum: Object.values(DOCUMENT_TYPES),
    required: true,
    index: true
  },
  cloudinary_public_id: {
    type: String,
    required: true
  },
  resource_type: {
    type: String,
    enum: ['image', 'raw', 'auto'],
    default: 'auto'
  },
  nombre_original: {
    type: String,
    required: true
  },
  tamano: {
    type: Number,
    required: true
  },
  fecha_documento: {
    type: Date,
    default: Date.now,
    index: true
  },
  pedido_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null,
    index: true
  },
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    default: null,
    index: true
  },
  notas: {
    type: String,
    default: ''
  },
  subido_por: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true,
  collection: 'documents'
});

documentSchema.index({ tipo: 1, fecha_documento: -1 });

export const Document = mongoose.model('Document', documentSchema);
