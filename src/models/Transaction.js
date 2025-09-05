const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['buy_native', 'buy_usdt', 'claim', 'refund'],
    index: true,
  },
  hash: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: /^0x[a-fA-F0-9]{64}$/,
    index: true,
  },
  address: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
    index: true,
  },
  amount: {
    type: String,
    default: null,
  },
  token: {
    type: String,
    default: null,
    enum: [null, 'BNB', 'USDT', 'WAVE'],
  },
  referrer: {
    type: String,
    default: null,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{40}$/,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
  blockNumber: {
    type: Number,
    default: null,
  },
  gasUsed: {
    type: String,
    default: null,
  },
  gasPrice: {
    type: String,
    default: null,
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'failed'],
    default: 'pending',
    index: true,
  },
}, {
  timestamps: true,
});

// Compound indexes for efficient queries
transactionSchema.index({ address: 1, timestamp: -1 });
transactionSchema.index({ type: 1, timestamp: -1 });
transactionSchema.index({ referrer: 1, timestamp: -1 });
transactionSchema.index({ status: 1, timestamp: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
