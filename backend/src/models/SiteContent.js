import mongoose from 'mongoose';

const siteContentSchema = new mongoose.Schema({
  bloque: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  cloudinary_public_id: {
    type: String,
    required: true
  },
  texto_alternativo: {
    type: String,
    required: [true, 'El texto alternativo es obligatorio para accesibilidad (RNF-04)'],
    trim: true
  },
  actualizado_por: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true,
  collection: 'site_content'
});

export const SiteContent = mongoose.model('SiteContent', siteContentSchema);
