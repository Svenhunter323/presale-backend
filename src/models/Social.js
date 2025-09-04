const mongoose = require('mongoose');

const socialSchema = new mongoose.Schema({
  wallet: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
    index: true,
  },
  twitter: {
    type: String,
    trim: true,
    match: /^[A-Za-z0-9_]{1,15}$/,
  },
  telegram: {
    type: String,
    trim: true,
    match: /^[A-Za-z0-9_]{5,32}$/,
  },
  discord: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true;
        // Either username format or ID format
        return /^[^#:@]{2,32}$/.test(v) || /^\d{16,20}$/.test(v);
      },
      message: 'Discord must be a valid username or ID'
    }
  },
}, {
  timestamps: true,
});

// Indexes
socialSchema.index({ wallet: 1 }, { unique: true });

module.exports = mongoose.model('Social', socialSchema);
