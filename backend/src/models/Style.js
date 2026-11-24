import mongoose from 'mongoose';

const styleSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    slugs_previos: {
      type: [String],
      default: [],
    },
    descripcion: {
      type: String,
      default: '',
    },
    imagen: {
      type: String,
      default: null,
    },
    orden: {
      type: Number,
      default: 0,
    },
    activo: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'styles',
  }
);

styleSchema.index({ slug: 1 }, { unique: true });

const Style = mongoose.model('Style', styleSchema);

export default Style;
