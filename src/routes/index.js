const express = require('express');
const router = express.Router();

// Import route modules
const healthRoutes = require('./v1/health');
const emailRoutes = require('./v1/email');
const socialRoutes = require('./v1/social');
const referralRoutes = require('./v1/referrals');
const adminRoutes = require('./v1/admin');
const chainRoutes = require('./v1/chain');
const transactionRoutes = require('./v1/transactions');

// Mount v1 routes
router.use('/v1/health', healthRoutes);
router.use('/v1/email', emailRoutes);
router.use('/v1/social', socialRoutes);
router.use('/v1/referrals', referralRoutes);
router.use('/v1/admin', adminRoutes);
router.use('/v1/chain', chainRoutes);
router.use('/v1/transactions', transactionRoutes);

module.exports = router;
