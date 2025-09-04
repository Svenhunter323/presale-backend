const app = require('./app');
const { connectDB } = require('./config/db');
const env = require('./config/env');
const pino = require('pino');

// Create logger
const logger = pino({
  name: 'server',
  level: env.LOG_LEVEL,
});

// Graceful shutdown handler
function gracefulShutdown(signal) {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  server.close((err) => {
    if (err) {
      logger.error({ err }, 'Error during server shutdown');
      process.exit(1);
    }
    
    logger.info('Server closed successfully');
    process.exit(0);
  });
  
  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
}

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.fatal({ reason, promise }, 'Unhandled promise rejection');
  process.exit(1);
});

// Handle graceful shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
async function startServer() {
  try {
    // Connect to database
    await connectDB();
    
    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info({
        port: env.PORT,
        env: env.NODE_ENV,
        nodeVersion: process.version,
        pid: process.pid,
      }, 'Server started successfully');
      
      // Log configuration info
      logger.info({
        corsOrigins: env.CORS_ORIGINS,
        blockCountries: env.BLOCK_COUNTRIES,
        chainEnabled: !!(env.CHAIN_CONTRACT_ADDRESS && env.CHAIN_ABI_PATH),
        geoProvider: env.USE_CF_GEO ? 'Cloudflare' : 'geoip-lite',
      }, 'Server configuration');
    });
    
    // Set server timeout
    server.timeout = 30000; // 30 seconds
    
    // Make server available for graceful shutdown
    global.server = server;
    
    return server;
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

// Start the server
if (require.main === module) {
  startServer();
}

module.exports = { startServer };
