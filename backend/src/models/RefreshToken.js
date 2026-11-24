import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  token_hash: {
    type: String,
    required: true,
    unique: true
  },
  revocado: {
    type: Boolean,
    default: false
  },
  expira: {
    type: Date,
    required: true
  }
}, {
  timestamps: true,
  collection: 'refresh_tokens'
});

refreshTokenSchema.index({ expira: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = mongoose.model('RefreshToken', refreshTokenSchema);
