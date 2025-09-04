const express = require('express');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateQuery } = require('../../utils/validators');
const { chainQuoteSchema } = require('../../utils/validators');
const { publicReadLimiter } = require('../../middleware/rateLimit');
const { getSaleState, getQuote, isChainEnabled } = require('../../services/chain');
const CONSTANTS = require('../../constants');

const router = express.Router();

// Middleware to check if chain features are enabled
function requireChainEnabled(req, res, next) {
  if (!isChainEnabled) {
    return res.status(503).json(errorResponse(
      'Chain features disabled',
      'CHAIN_DISABLED'
    ));
  }
  next();
}

// Get sale state from contract
router.get('/sale-state',
  publicReadLimiter,
  requireChainEnabled,
  async (req, res, next) => {
    try {
      const saleState = await getSaleState();
      
      // Set cache headers
      res.setHeader('Cache-Control', 'public, max-age=5');
      
      res.json(successResponse(saleState));
    } catch (error) {
      next(error);
    }
  }
);

// Get quote for token purchase
router.get('/quote',
  publicReadLimiter,
  requireChainEnabled,
  validateQuery(chainQuoteSchema),
  async (req, res, next) => {
    try {
      const { kind, amount } = req.validatedQuery;
      
      const quote = await getQuote(kind, amount);
      
      // Set cache headers (shorter cache for quotes)
      res.setHeader('Cache-Control', 'public, max-age=2');
      
      res.json(successResponse(quote));
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
