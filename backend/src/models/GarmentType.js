import mongoose from 'mongoose';

const garmentTypeSchema = new mongoose.Schema(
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
    orden: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'garment_types',
  }
);

const GarmentType = mongoose.model('GarmentType', garmentTypeSchema);

export default GarmentType;
