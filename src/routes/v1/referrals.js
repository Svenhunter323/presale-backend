const express = require('express');
const { nanoid } = require('nanoid');
const Referral = require('../../models/Referral');
const Click = require('../../models/Click');
const Purchase = require('../../models/Purchase');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateRequest } = require('../../utils/validators');
const { referralRegisterSchema, referralClickSchema, referralAttributeSchema } = require('../../utils/validators');
const { writeLimiter, referralClickLimiter } = require('../../middleware/rateLimit');
const { normalizeAddress } = require('../../utils/parse');
const { getCountryFromRequest } = require('../../services/geo');
const env = require('../../config/env');

const router = express.Router();

// Register referrer and get code
router.post('/register',
  writeLimiter,
  validateRequest(referralRegisterSchema),
  async (req, res, next) => {
    try {
      const { referrer } = req.validatedBody;
      const normalizedReferrer = normalizeAddress(referrer);
      
      // Check if referrer already has a code
      let referral = await Referral.findOne({ referrer: normalizedReferrer });
      
      if (referral) {
        // Return existing code (idempotent)
        
        return res.json(successResponse({
          code: referral.code,
          link: `${env.REF_BASE_URL}${referral.code}`,
          existing: true
        }));
      }
      
      // Generate new unique code
      let code;
      let attempts = 0;
      const maxAttempts = 10;
      
      do {
        code = nanoid(env.REF_CODE_LENGTH);
        attempts++;
        
        if (attempts > maxAttempts) {
          throw new Error('Failed to generate unique referral code');
        }
      } while (await Referral.findOne({ code }));
      
      // Create new referral
      referral = await Referral.create({
        referrer: normalizedReferrer,
        code
      });
      
      
      res.json(successResponse({
        code: referral.code,
        link: `${env.REF_BASE_URL}${referral.code}`,
        existing: false
      }));
    } catch (error) {
      next(error);
    }
  }
);

// Resolve referral code to referrer
router.get('/resolve/:code', async (req, res, next) => {
  try {
    const { code } = req.params;
    
    const referral = await Referral.findOne({ code });
    
    if (!referral) {
      return res.status(404).json(errorResponse(
        'Referral code not found',
        'REFERRAL_NOT_FOUND'
      ));
    }
    
    res.json(successResponse({
      referrer: referral.referrer,
      code: referral.code,
      createdAt: referral.createdAt
    }));
  } catch (error) {
    next(error);
  }
});

// Track referral click
router.post('/click',
  referralClickLimiter,
  validateRequest(referralClickSchema),
  async (req, res, next) => {
    try {
      const { code } = req.validatedBody;
      
      // Verify code exists
      const referral = await Referral.findOne({ code });
      if (!referral) {
        return res.status(404).json(errorResponse(
          'Referral code not found',
          'REFERRAL_NOT_FOUND'
        ));
      }
      
      // Get geo info
      const { country, ip } = getCountryFromRequest(req);
      
      // Record click
      await Click.create({
        code,
        ip,
        userAgent: req.get('User-Agent') || 'Unknown',
        country,
        timestamp: new Date()
      });
      
      
      res.json(successResponse({
        code,
        timestamp: new Date().toISOString()
      }));
    } catch (error) {
      next(error);
    }
  }
);

// Attribute purchase to referral
router.post('/attribute',
  writeLimiter,
  validateRequest(referralAttributeSchema),
  async (req, res, next) => {
    try {
      const { buyer, code, txHash, amountUsdtUnits } = req.validatedBody;
      
      // Verify code exists
      const referral = await Referral.findOne({ code });
      if (!referral) {
        return res.status(404).json(errorResponse(
          'Referral code not found',
          'REFERRAL_NOT_FOUND'
        ));
      }
      
      const purchaseData = {
        buyer: normalizeAddress(buyer),
        code,
        amountUsdtUnits,
        chainId: env.CHAIN_ID,
        timestamp: new Date()
      };
      
      if (txHash) {
        purchaseData.txHash = txHash.toLowerCase();
      }
      
      try {
        const purchase = await Purchase.create(purchaseData);
        
        
        res.json(successResponse({
          buyer: purchase.buyer,
          code: purchase.code,
          txHash: purchase.txHash,
          amountUsdtUnits: purchase.amountUsdtUnits,
          timestamp: purchase.timestamp
        }));
      } catch (error) {
        // Handle duplicate txHash
        if (error.code === 11000 && txHash) {
          const existingPurchase = await Purchase.findOne({ txHash: purchaseData.txHash });
          
          
          return res.json(successResponse({
            buyer: existingPurchase.buyer,
            code: existingPurchase.code,
            txHash: existingPurchase.txHash,
            amountUsdtUnits: existingPurchase.amountUsdtUnits,
            timestamp: existingPurchase.timestamp,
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

module.exports = router;
