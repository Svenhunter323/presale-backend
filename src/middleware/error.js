const env = require('../config/env');
const { errorResponse } = require('../utils/response');

function errorHandler(err, req, res, next) {
  // Log error to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Request error:', {
      error: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip
    });
  }

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json(errorResponse(
      'Validation failed',
      'VALIDATION_ERROR',
      env.NODE_ENV === 'development' ? { details: err.message } : undefined
    ));
  }

  if (err.name === 'CastError') {
    return res.status(400).json(errorResponse(
      'Invalid data format',
      'CAST_ERROR'
    ));
  }

  if (err.code === 11000) {
    return res.status(409).json(errorResponse(
      'Duplicate entry',
      'DUPLICATE_ERROR'
    ));
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(errorResponse(
      'Invalid token',
      'INVALID_TOKEN'
    ));
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(errorResponse(
      'Token expired',
      'TOKEN_EXPIRED'
    ));
  }

  // CORS errors
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json(errorResponse(
      'CORS policy violation',
      'CORS_ERROR'
    ));
  }

  // Default error response
  const statusCode = err.statusCode || err.status || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;
  
  res.status(statusCode).json(errorResponse(
    message,
    'SERVER_ERROR',
    env.NODE_ENV === 'development' ? { stack: err.stack } : undefined
  ));
}

// 404 handler
function notFoundHandler(req, res) {
  res.status(404).json(errorResponse(
    'Route not found',
    'NOT_FOUND',
    { path: req.path, method: req.method }
  ));
}

module.exports = {
  errorHandler,
  notFoundHandler
};
