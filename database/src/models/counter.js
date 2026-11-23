import { model, Schema } from 'mongoose';

const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { collection: 'counters', versionKey: false },
);

/** Siguiente número de una serie con $inc atómico (TRD §3). Acepta la sesión de la transacción. */
counterSchema.statics.next = async function next(series, { session } = {}) {
  const counter = await this.findOneAndUpdate(
    { _id: series },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return counter.seq;
};

export const Counter = model('Counter', counterSchema);
