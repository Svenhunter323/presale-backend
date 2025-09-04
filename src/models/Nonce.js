const mongoose = require('mongoose');

const nonceSchema = new mongoose.Schema({
  address: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
    index: true,
  },
  nonce: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true,
  },
}, {
  timestamps: true,
});

// TTL index for automatic cleanup
nonceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
nonceSchema.index({ address: 1 });

module.exports = mongoose.model('Nonce', nonceSchema);
