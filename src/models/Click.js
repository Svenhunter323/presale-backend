const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  ip: {
    type: String,
    required: true,
  },
  userAgent: {
    type: String,
    required: true,
  },
  country: {
    type: String,
    uppercase: true,
    trim: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: false,
});

// Indexes
clickSchema.index({ code: 1, timestamp: -1 });
clickSchema.index({ code: 1, ip: 1, timestamp: -1 }); // For deduplication

module.exports = mongoose.model('Click', clickSchema);
