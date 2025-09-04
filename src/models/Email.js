const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  wallet: {
    type: String,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
  },
  subscribedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
emailSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('Email', emailSchema);
