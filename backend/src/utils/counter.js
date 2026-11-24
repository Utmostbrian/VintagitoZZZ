import { Counter } from '../models/Counter.js';

export async function getNextOrderCode(session = null) {
  const currentYear = new Date().getFullYear();
  const counterId = `orden-${currentYear}`;

  const options = {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true
  };
  if (session) {
    options.session = session;
  }

  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    options
  );

  const paddedSeq = String(counter.seq).padStart(4, '0');
  return `ORD-${currentYear}-${paddedSeq}`;
}
