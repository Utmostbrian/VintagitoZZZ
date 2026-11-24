import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      required: true,
    },
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    sesion: {
      type: String,
      default: null,
    },
    filtros: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    utm: {
      source: { type: String, default: null },
      medium: { type: String, default: null },
      campaign: { type: String, default: null },
    },
  },
  {
    timestamps: true,
    collection: 'events',
  }
);

// TTL de 400 dias (34560000 segundos)
eventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 34560000 });

const Event = mongoose.model('Event', eventSchema);

export default Event;
