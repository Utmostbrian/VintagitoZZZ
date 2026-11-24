import mongoose from 'mongoose';

const styleSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  slugs_previos: {
    type: [String],
    default: []
  },
  descripcion: {
    type: String,
    default: ''
  },
  imagen: {
    type: String, // Cloudinary public_id
    default: ''
  },
  orden: {
    type: Number,
    default: 0
  },
  activo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'styles'
});

export const Style = mongoose.model('Style', styleSchema);
