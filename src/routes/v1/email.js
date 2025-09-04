const express = require('express');
const Email = require('../../models/Email');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateRequest } = require('../../utils/validators');
const { emailSubscribeSchema, emailUnsubscribeSchema } = require('../../utils/validators');
const { writeLimiter } = require('../../middleware/rateLimit');
const { normalizeAddress, normalizeEmail } = require('../../utils/parse');

const router = express.Router();

// Subscribe to email list
router.post('/subscribe', 
  writeLimiter,
  validateRequest(emailSubscribeSchema),
  async (req, res, next) => {
    try {
      const { email, wallet } = req.validatedBody;
      
      const emailData = {
        email: normalizeEmail(email),
        subscribedAt: new Date()
      };
      
      if (wallet) {
        emailData.wallet = normalizeAddress(wallet);
      }

      // Try to create new subscription
      try {
        const newEmail = await Email.create(emailData);
        
        res.json(successResponse({
          email: newEmail.email,
          subscribedAt: newEmail.subscribedAt,
          alreadySubscribed: false
        }));
      } catch (error) {
        // Handle duplicate email (idempotent response)
        if (error.code === 11000) {
          const existingEmail = await Email.findOne({ email: emailData.email });
          
          res.json(successResponse({
            email: existingEmail.email,
            subscribedAt: existingEmail.subscribedAt,
            alreadySubscribed: true
          }));
        } else {
          throw error;
        }
      }
    } catch (error) {
      next(error);
    }
  }
);

// Unsubscribe from email list
router.delete('/unsubscribe',
  writeLimiter,
  validateRequest(emailUnsubscribeSchema),
  async (req, res, next) => {
    try {
      const { email } = req.validatedBody;
      const normalizedEmail = normalizeEmail(email);
      
      const result = await Email.deleteOne({ email: normalizedEmail });
      
      if (result.deletedCount > 0) {
        res.json(successResponse({
          email: normalizedEmail,
          removed: true
        }));
      } else {
        // Idempotent response for non-existent email
        res.json(successResponse({
          email: normalizedEmail,
          removed: false
        }));
      }
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
