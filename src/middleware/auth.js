const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { errorResponse } = require('../utils/response');

function requireAdmin(req, res, next) {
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
      return res.status(401).json(errorResponse(
        'Access denied. No token provided',
        'NO_TOKEN'
      ));
    }

    // Verify JWT
    const decoded = jwt.verify(token, env.JWT_SECRET);
    
    // Check if user is admin/owner
    if (decoded.role !== 'owner') {
      return res.status(403).json(errorResponse(
        'Access denied. Admin privileges required',
        'INSUFFICIENT_PRIVILEGES'
      ));
    }

    // Attach admin address to request
    req.adminAddress = decoded.sub;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json(errorResponse(
        'Invalid token',
        'INVALID_TOKEN'
      ));
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json(errorResponse(
        'Token expired',
        'TOKEN_EXPIRED'
      ));
    }

    return res.status(500).json(errorResponse(
      'Authentication error',
      'AUTH_ERROR'
    ));
  }
}

module.exports = {
  requireAdmin
};
