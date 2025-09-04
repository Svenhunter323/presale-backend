const env = require('../config/env');

const CONSTANTS = {
  // Cache TTLs
  CHAIN_CACHE_TTL: 5000, // 5 seconds
  
  // Nonce expiry
  NONCE_EXPIRY_MINUTES: 5,
  
  // Cookie settings
  COOKIE_OPTIONS: {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Validation limits
  MAX_REFERRAL_CODE_LENGTH: 32,
  MIN_REFERRAL_CODE_LENGTH: 4,
  
  // Error codes
  ERROR_CODES: {
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    NOT_FOUND: 'NOT_FOUND',
    DUPLICATE_ERROR: 'DUPLICATE_ERROR',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    GEO_BLOCKED: 'GEO_BLOCKED',
    CHAIN_DISABLED: 'CHAIN_DISABLED',
    INVALID_SIGNATURE: 'INVALID_SIGNATURE',
    NONCE_EXPIRED: 'NONCE_EXPIRED',
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
  }
};

module.exports = CONSTANTS;
