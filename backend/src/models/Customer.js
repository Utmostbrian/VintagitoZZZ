import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    telefono: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    consentimiento: {
      aceptado: { type: Boolean, default: false },
      fecha: { type: Date, default: null },
      version_aviso: { type: String, default: null },
    },
    origen_utm: {
      source: { type: String, default: null },
      medium: { type: String, default: null },
      campaign: { type: String, default: null },
    },
    notas: {
      type: String,
      default: '',
    },
    segmento: {
      type: String,
      enum: ['recurrente', 'nuevo', 'en_riesgo', 'inactivo'],
      default: 'nuevo',
    },
  },
  {
    timestamps: true,
    collection: 'customers',
  }
);

customerSchema.index({ telefono: 1 }, { unique: true });

const Customer = mongoose.model('Customer', customerSchema);

export default Customer;
