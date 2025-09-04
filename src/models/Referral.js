const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  referrer: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
    index: true,
  },
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Indexes
referralSchema.index({ code: 1 }, { unique: true });
referralSchema.index({ referrer: 1 });

module.exports = mongoose.model('Referral', referralSchema);
