import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      default: 0,
    },
  },
  {
    collection: 'counters',
    // Sin timestamps, es un documento auxiliar simple
  }
);

const Counter = mongoose.model('Counter', counterSchema);

export default Counter;
