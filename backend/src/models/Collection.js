import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema(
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
    estilo_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Style',
      required: true,
      index: true,
    },
    portada: {
      type: String,
      default: null,
    },
    fecha_lanzamiento: {
      type: Date,
      default: null,
    },
    orden: {
      type: Number,
      default: 0,
    },
    activa: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'collections',
  }
);

const Collection = mongoose.model('Collection', collectionSchema);

export default Collection;
