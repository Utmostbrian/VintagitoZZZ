import mongoose from 'mongoose';

const socialPostSchema = new mongoose.Schema(
  {
    plataforma: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    id_externo: {
      type: String,
      default: null,
    },
    imagen: {
      type: String,
      default: null,
    },
    texto: {
      type: String,
      default: '',
    },
    fecha: {
      type: Date,
      default: null,
    },
    origen: {
      type: String,
      enum: ['api', 'manual'],
      default: 'manual',
    },
    product_ids: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
  },
  {
    timestamps: true,
    collection: 'social_posts',
  }
);

const SocialPost = mongoose.model('SocialPost', socialPostSchema);

export default SocialPost;
