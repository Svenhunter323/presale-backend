const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

// Import configuration
const env = require('./config/env');

// Import middleware
const requestIdMiddleware = require('./middleware/requestId');
const corsMiddleware = require('./middleware/cors');
const geofenceMiddleware = require('./middleware/geofence');
const { errorHandler, notFoundHandler } = require('./middleware/error');

// Import routes
const routes = require('./routes');

// Create Express app
const app = express();

// Trust proxy (important for getting real IP addresses behind reverse proxy)
app.set('trust proxy', 1);

// Request ID middleware (must be first)
app.use(requestIdMiddleware);

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS middleware
app.use(corsMiddleware);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parsing middleware
app.use(cookieParser());

// Geofencing middleware (applies to all routes)
app.use(geofenceMiddleware);

// Health check route (before other routes, no rate limiting)
app.get('/', (req, res) => {
  res.json({
    ok: true,
    message: 'Presale Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API routes
app.use('/api', routes);

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
