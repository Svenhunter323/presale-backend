const { z } = require('zod');

// Environment validation schema
const envSchema = z.object({
  // Required
  PORT: z.string().transform(Number).pipe(z.number().int().positive()),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGO_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_TTL: z.string().default('7d'),
  OWNER_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  CORS_ORIGINS: z.string().min(1),
  CHAIN_ID: z.string().transform(Number).pipe(z.number().int().positive()),
  
  // Optional
  EXPLORER_BASE: z.string().optional(),
  REF_BASE_URL: z.string().url().optional(),
  REF_CODE_LENGTH: z.string().transform(Number).pipe(z.number().int().positive()).default('8'),
  BLOCK_COUNTRIES: z.string().default(''),
  USE_CF_GEO: z.string().transform(val => val === 'true').default('false'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CHAIN_RPC_URL: z.string().url().optional(),
  CHAIN_CONTRACT_ADDRESS: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  CHAIN_ABI_PATH: z.string().optional(),
});

// Load and validate environment variables
function loadEnv() {
  require('dotenv').config();
  
  try {
    const env = envSchema.parse(process.env);
    
    // Normalize and process values
    env.OWNER_ADDRESS = env.OWNER_ADDRESS.toLowerCase();
    env.CORS_ORIGINS = env.CORS_ORIGINS.split(',').map(origin => origin.trim());
    env.BLOCK_COUNTRIES = env.BLOCK_COUNTRIES 
      ? env.BLOCK_COUNTRIES.split(',').map(country => country.trim().toUpperCase())
      : [];
    
    // Set default explorer base if not provided
    if (!env.EXPLORER_BASE) {
      const explorerMap = {
        1: 'https://etherscan.io',
        56: 'https://bscscan.com',
        137: 'https://polygonscan.com',
        43114: 'https://snowtrace.io',
        250: 'https://ftmscan.com',
        42161: 'https://arbiscan.io',
        10: 'https://optimistic.etherscan.io',
      };
      env.EXPLORER_BASE = explorerMap[env.CHAIN_ID] || 'https://etherscan.io';
    }
    
    // Set default ref base URL if not provided
    if (!env.REF_BASE_URL) {
      env.REF_BASE_URL = `http://localhost:${env.PORT}/ref/`;
    }
    
    return env;
  } catch (error) {
    console.error('Environment validation failed:');
    if (error.errors) {
      error.errors.forEach(err => {
        console.error(`  ${err.path.join('.')}: ${err.message}`);
      });
    } else {
      console.error(error.message);
    }
    process.exit(1);
  }
}

module.exports = loadEnv();
