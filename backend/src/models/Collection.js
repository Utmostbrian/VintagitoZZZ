import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema({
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
  estilo_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Style',
    required: true,
    index: true
  },
  descripcion: {
    type: String,
    default: ''
  },
  portada: {
    type: String, // Cloudinary public_id
    default: ''
  },
  fecha_lanzamiento: {
    type: Date,
    default: null
  },
  orden: {
    type: Number,
    default: 0
  },
  activa: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'collections'
});

export const Collection = mongoose.model('Collection', collectionSchema);
