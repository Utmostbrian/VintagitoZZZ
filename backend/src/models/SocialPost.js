import mongoose from 'mongoose';

const socialPostSchema = new mongoose.Schema({
  plataforma: {
    type: String,
    default: 'instagram'
  },
  url: {
    type: String,
    required: true
  },
  id_externo: {
    type: String,
    default: null
  },
  imagen: {
    type: String, // Cloudinary public_id o URL
    default: ''
  },
  texto: {
    type: String,
    default: ''
  },
  fecha: {
    type: Date,
    default: Date.now
  },
  origen: {
    type: String,
    enum: ['api', 'manual'],
    default: 'manual'
  },
  product_ids: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }]
}, {
  timestamps: true,
  collection: 'social_posts'
});

export const SocialPost = mongoose.model('SocialPost', socialPostSchema);
