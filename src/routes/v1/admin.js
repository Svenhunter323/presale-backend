const express = require('express');
const { successResponse, errorResponse } = require('../../utils/response');
const { validateRequest, validateQuery } = require('../../utils/validators');
const { adminChallengeSchema, adminVerifySchema, adminBlocklistSchema } = require('../../utils/validators');
const { adminAuthLimiter } = require('../../middleware/rateLimit');
const { requireAdmin } = require('../../middleware/auth');
const { createAuthChallenge, verifySignature } = require('../../services/sig');
const { createAdminToken } = require('../../services/jwt');
const { getMetrics, getReferralStats } = require('../../services/metrics');
const { parseInteger } = require('../../utils/parse');
const CONSTANTS = require('../../constants');
const env = require('../../config/env');
const { nanoid } = require('nanoid');

const router = express.Router();

// In-memory blocklist override for demo (could be persisted later)
let blocklistOverride = null;

// Admin auth challenge
router.post('/auth/challenge',
  adminAuthLimiter,
  async (req, res, next) => {
    try {
      const address = (req.body.address || '').trim();
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
        return res.status(400).json({ ok: false, message: 'Invalid address' });
      }
      
      const normalizedAddress = address.toLowerCase();
      const { nonce, message, expiresAt } = await createAuthChallenge(normalizedAddress);
      
      return res.json({ ok: true, data: { nonce, message, expiresAt } });
    } catch (error) {
      next(error);
    }
  }
);

// Admin auth verify
router.post('/auth/verify',
  adminAuthLimiter,
  async (req, res, next) => {
    try {
      const address = (req.body.address || '').trim();
      const signature = req.body.signature;
      
      if (!/^0x[a-fA-F0-9]{40}$/.test(address) || !signature) {
        return res.status(400).json({ ok: false, message: 'Invalid payload' });
      }
      
      const normalizedAddress = address.toLowerCase();
      
      await verifySignature(normalizedAddress, signature);
      
      // Create JWT token
      const token = createAdminToken(normalizedAddress);
      
      // Set HTTP-only cookie
      res.cookie('token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: CONSTANTS.COOKIE_OPTIONS.maxAge
      });
      
      return res.json({ ok: true, data: { address: normalizedAddress } });
    } catch (error) {
      const statusCode = error.message === 'Challenge expired' ? 400 : 
                        error.message === 'Not owner' ? 403 : 401;
      
      return res.status(statusCode).json({ ok: false, message: error.message });
    }
  }
);

// Get metrics (requires admin auth)
router.get('/metrics',
  requireAdmin,
  async (req, res, next) => {
    try {
      const metrics = await getMetrics();
      
      res.json(successResponse(metrics));
    } catch (error) {
      next(error);
    }
  }
);

// Get referrals with search and pagination (requires admin auth)
router.get('/referrals',
  requireAdmin,
  async (req, res, next) => {
    try {
      const search = req.query.search || '';
      const page = parseInteger(req.query.page, 1);
      const limit = Math.min(parseInteger(req.query.limit, 20), CONSTANTS.MAX_PAGE_SIZE);
      
      const result = await getReferralStats(search, page, limit);
      
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }
);

// Override blocklist for demo (requires admin auth)
router.post('/blocklist',
  requireAdmin,
  validateRequest(adminBlocklistSchema),
  async (req, res, next) => {
    try {
      const { countries } = req.validatedBody;
      
      blocklistOverride = countries;
      
      
      res.json(successResponse({
        countries: blocklistOverride,
        message: 'Blocklist updated (in-memory override)'
      }));
    } catch (error) {
      next(error);
    }
  }
);

// Get current blocklist (requires admin auth)
router.get('/blocklist',
  requireAdmin,
  async (req, res, next) => {
    try {
      const currentBlocklist = blocklistOverride || env.BLOCK_COUNTRIES;
      
      res.json(successResponse({
        countries: currentBlocklist,
        source: blocklistOverride ? 'override' : 'environment'
      }));
    } catch (error) {
      next(error);
    }
  }
);

// Check authentication status
router.get('/auth/status',
  async (req, res, next) => {
    try {
      let token = null;

      // Check Authorization header first
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      
      // Fallback to cookie
      if (!token && req.cookies.token) {
        token = req.cookies.token;
      }

      if (!token) {
        return res.json(successResponse({
          authenticated: false,
          address: null
        }));
      }

      // Verify JWT
      const { verifyToken } = require('../../services/jwt');
      const decoded = verifyToken(token);
      
      // Check if user is admin/owner
      if (decoded.role !== 'owner') {
        return res.json(successResponse({
          authenticated: false,
          address: null
        }));
      }

      res.json(successResponse({
        authenticated: true,
        address: decoded.sub
      }));
    } catch (error) {
      // Token invalid or expired
      res.json(successResponse({
        authenticated: false,
        address: null
      }));
    }
  }
);

// Admin logout
router.post('/auth/logout',
  requireAdmin,
  async (req, res, next) => {
    try {
      // Clear the cookie
      res.clearCookie('token', {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax'
      });
      
      
      res.json(successResponse({
        message: 'Logged out successfully'
      }));
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
