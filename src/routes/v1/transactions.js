const express = require('express');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateRequest } = require('../../utils/validators');
const { transactionLogSchema } = require('../../utils/validators');
const { writeLimiter } = require('../../middleware/rateLimit');
const Transaction = require('../../models/Transaction');
const { normalizeAddress } = require('../../utils/parse');

const router = express.Router();

// Log transaction
router.post('/log',
  writeLimiter,
  validateRequest(transactionLogSchema),
  async (req, res, next) => {
    try {
      const { type, hash, address, amount, token, referrer, blockNumber, gasUsed, gasPrice, status } = req.validatedBody;
      
      // Normalize addresses
      const normalizedAddress = normalizeAddress(address);
      const normalizedReferrer = referrer ? normalizeAddress(referrer) : null;
      const normalizedHash = hash.toLowerCase();
      
      // Prepare transaction data
      const transactionData = {
        type,
        hash: normalizedHash,
        address: normalizedAddress,
        amount,
        token,
        referrer: normalizedReferrer,
        blockNumber,
        gasUsed,
        gasPrice,
        status: status || 'pending',
        timestamp: new Date()
      };
      
      try {
        // Try to create new transaction
        const transaction = await Transaction.create(transactionData);
        
        res.json(successResponse({
          id: transaction._id,
          type: transaction.type,
          hash: transaction.hash,
          address: transaction.address,
          amount: transaction.amount,
          token: transaction.token,
          referrer: transaction.referrer,
          status: transaction.status,
          timestamp: transaction.timestamp
        }));
      } catch (error) {
        // Handle duplicate transaction hash (idempotent response)
        if (error.code === 11000) {
          const existingTransaction = await Transaction.findOne({ hash: normalizedHash });
          
          return res.json(successResponse({
            id: existingTransaction._id,
            type: existingTransaction.type,
            hash: existingTransaction.hash,
            address: existingTransaction.address,
            amount: existingTransaction.amount,
            token: existingTransaction.token,
            referrer: existingTransaction.referrer,
            status: existingTransaction.status,
            timestamp: existingTransaction.timestamp,
            duplicate: true
          }));
        }
        throw error;
      }
    } catch (error) {
      next(error);
    }
  }
);

// Get transactions by address
router.get('/address/:address',
  async (req, res, next) => {
    try {
      const address = req.params.address;
      
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
        return res.status(400).json({
          ok: false,
          message: 'Invalid address format'
        });
      }
      
      const normalizedAddress = normalizeAddress(address);
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
      const skip = (page - 1) * limit;
      
      const [transactions, total] = await Promise.all([
        Transaction.find({ address: normalizedAddress })
          .sort({ timestamp: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Transaction.countDocuments({ address: normalizedAddress })
      ]);
      
      res.json(successResponse({
        transactions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }));
    } catch (error) {
      next(error);
    }
  }
);

// Get transaction by hash
router.get('/hash/:hash',
  async (req, res, next) => {
    try {
      const hash = req.params.hash;
      
      if (!/^0x[a-fA-F0-9]{64}$/.test(hash)) {
        return res.status(400).json({
          ok: false,
          message: 'Invalid transaction hash format'
        });
      }
      
      const normalizedHash = hash.toLowerCase();
      const transaction = await Transaction.findOne({ hash: normalizedHash }).lean();
      
      if (!transaction) {
        return res.status(404).json({
          ok: false,
          message: 'Transaction not found'
        });
      }
      
      res.json(successResponse(transaction));
    } catch (error) {
      next(error);
    }
  }
);

// Update transaction status
router.patch('/:id/status',
  writeLimiter,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { status, blockNumber, gasUsed, gasPrice } = req.body;
      
      if (!['pending', 'confirmed', 'failed'].includes(status)) {
        return res.status(400).json({
          ok: false,
          message: 'Invalid status. Must be: pending, confirmed, or failed'
        });
      }
      
      const updateData = { status };
      if (blockNumber !== undefined) updateData.blockNumber = blockNumber;
      if (gasUsed !== undefined) updateData.gasUsed = gasUsed;
      if (gasPrice !== undefined) updateData.gasPrice = gasPrice;
      
      const transaction = await Transaction.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      );
      
      if (!transaction) {
        return res.status(404).json({
          ok: false,
          message: 'Transaction not found'
        });
      }
      
      res.json(successResponse(transaction));
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
