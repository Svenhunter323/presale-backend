const { z } = require('zod');

// Email validation schema
const emailSubscribeSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional()
});

const emailUnsubscribeSchema = z.object({
  email: z.string().email().toLowerCase().trim()
});

// Social validation schemas
const socialConnectSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  twitter: z.string().regex(/^[A-Za-z0-9_]{1,15}$/).optional(),
  telegram: z.string().regex(/^[A-Za-z0-9_]{5,32}$/).optional(),
  discord: z.string().refine(val => {
    if (!val) return true;
    return /^[^#:@]{2,32}$/.test(val) || /^\d{16,20}$/.test(val);
  }, { message: 'Discord must be a valid username or ID' }).optional()
});

// Referral validation schemas
const referralRegisterSchema = z.object({
  referrer: z.string().regex(/^0x[a-fA-F0-9]{40}$/)
});

const referralClickSchema = z.object({
  code: z.string().min(1).trim()
});

const referralAttributeSchema = z.object({
  buyer: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  code: z.string().min(1).trim(),
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/).optional(),
  amountUsdtUnits: z.string().min(1)
});

// Admin validation schemas
const adminChallengeSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/)
});

const adminVerifySchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  signature: z.string().regex(/^0x[a-fA-F0-9]{130}$/)
});

const adminBlocklistSchema = z.object({
  countries: z.array(z.string().length(2).toUpperCase())
});

// Chain validation schemas
const chainQuoteSchema = z.object({
  kind: z.enum(['native', 'usdt']),
  amount: z.string().min(1)
});

// Transaction validation schemas
const transactionLogSchema = z.object({
  type: z.enum(['buy_native', 'buy_usdt', 'claim', 'refund']),
  hash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  amount: z.string().optional().nullable(),
  token: z.enum(['BNB', 'USDT', 'WAVE']).optional().nullable(),
  referrer: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional().nullable(),
  blockNumber: z.number().int().positive().optional().nullable(),
  gasUsed: z.string().optional().nullable(),
  gasPrice: z.string().optional().nullable(),
  status: z.enum(['pending', 'confirmed', 'failed']).default('pending')
});

// Validation helper functions
function validateRequest(schema) {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.body);
      req.validatedBody = validated;
      next();
    } catch (error) {

      console.log("validation error---->", error)
      return res.status(400).json({
        ok: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: error.errors
      });
    }
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    try {
      const validated = schema.parse(req.query);
      req.validatedQuery = validated;
      next();
    } catch (error) {
      return res.status(400).json({
        ok: false,
        message: 'Query validation failed',
        code: 'QUERY_VALIDATION_ERROR',
        details: error.errors
      });
    }
  };
}

module.exports = {
  emailSubscribeSchema,
  emailUnsubscribeSchema,
  socialConnectSchema,
  referralRegisterSchema,
  referralClickSchema,
  referralAttributeSchema,
  adminChallengeSchema,
  adminVerifySchema,
  adminBlocklistSchema,
  chainQuoteSchema,
  transactionLogSchema,
  validateRequest,
  validateQuery
};
