const rateLimit = require('express-rate-limit');

// Public read routes rate limiter
const publicReadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  message: {
    ok: false,
    message: 'Too many requests, please try again later',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

// Write routes rate limiter
const writeLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: {
    ok: false,
    message: 'Too many write requests, please try again later',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

// Admin auth rate limiter with lockout
const adminAuthAttempts = new Map();

const adminAuthLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 requests per minute
  message: {
    ok: false,
    message: 'Too many admin auth attempts, please try again later',
    code: 'ADMIN_AUTH_RATE_LIMIT'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
});

// Referral click rate limiter (per IP + code combination)
const referralClickLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 clicks per minute per IP+code
  message: {
    ok: false,
    message: 'Too many referral clicks, please try again later',
    code: 'REFERRAL_CLICK_RATE_LIMIT'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.body.code || 'unknown'}`,
});

module.exports = {
  publicReadLimiter,
  writeLimiter,
  adminAuthLimiter,
  referralClickLimiter,
  adminAuthAttempts
};
