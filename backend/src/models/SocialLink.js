import mongoose from 'mongoose';

const socialLinkSchema = new mongoose.Schema({
  plataforma: {
    type: String,
    required: true,
    trim: true
  },
  url: {
    type: String,
    required: true,
    trim: true
  },
  visible: {
    type: Boolean,
    default: true
  },
  orden: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  collection: 'social_links'
});

export const SocialLink = mongoose.model('SocialLink', socialLinkSchema);
