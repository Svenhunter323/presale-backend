const express = require('express');
const mongoose = require('mongoose');
const { successResponse } = require('../../utils/response');
const { publicReadLimiter } = require('../../middleware/rateLimit');

const router = express.Router();

// Health check endpoint
router.get('/', publicReadLimiter, (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    memory: process.memoryUsage(),
    requestId: req.id
  };

  res.json(successResponse(health));
});

module.exports = router;
