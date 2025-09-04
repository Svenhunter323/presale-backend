const express = require('express');
const Social = require('../../models/Social');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateRequest } = require('../../utils/validators');
const { socialConnectSchema } = require('../../utils/validators');
const { writeLimiter } = require('../../middleware/rateLimit');
const { normalizeAddress, sanitizeString } = require('../../utils/parse');

const router = express.Router();

// Connect/Update social links
router.post('/connect',
  writeLimiter,
  validateRequest(socialConnectSchema),
  async (req, res, next) => {
    try {
      const { wallet, twitter, telegram, discord } = req.validatedBody;
      
      const socialData = {
        wallet: normalizeAddress(wallet)
      };
      
      if (twitter) socialData.twitter = sanitizeString(twitter);
      if (telegram) socialData.telegram = sanitizeString(telegram);
      if (discord) socialData.discord = sanitizeString(discord);
      
      // Upsert social connections
      const social = await Social.findOneAndUpdate(
        { wallet: socialData.wallet },
        { 
          ...socialData,
          updatedAt: new Date()
        },
        { 
          upsert: true, 
          new: true,
          runValidators: true
        }
      );
      
      
      res.json(successResponse({
        wallet: social.wallet,
        twitter: social.twitter,
        telegram: social.telegram,
        discord: social.discord,
        updatedAt: social.updatedAt
      }));
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
