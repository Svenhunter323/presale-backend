const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  buyer: {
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
    trim: true,
    index: true,
  },
  txHash: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    match: /^0x[a-fA-F0-9]{64}$/,
  },
  amountUsdtUnits: {
    type: String,
    required: true,
  },
  chainId: {
    type: Number,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
});

// Indexes
purchaseSchema.index({ txHash: 1 }, { unique: true, sparse: true });
purchaseSchema.index({ code: 1, timestamp: -1 });
purchaseSchema.index({ buyer: 1, timestamp: -1 });
purchaseSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);
