import mongoose from 'mongoose';

const siteContentSchema = new mongoose.Schema(
  {
    bloque: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    cloudinary_public_id: {
      type: String,
      default: null,
    },
    texto_alternativo: {
      type: String,
      default: '',
    },
    actualizado_por: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'site_content',
  }
);

const SiteContent = mongoose.model('SiteContent', siteContentSchema);

export default SiteContent;
