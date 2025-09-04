# Presale Backend

Production-ready Node.js + Express + MongoDB backend for crypto presale on BNB Chain with wallet signature authentication, geofencing, referral system, and optional on-chain state reading.

## Features

- **Email Management**: Subscribe/unsubscribe with optional wallet linking
- **Social Connections**: Link Twitter, Telegram, Discord to wallet addresses
- **Referral System**: Generate codes, track clicks, attribute purchases
- **Admin Dashboard**: Wallet signature auth, metrics, referral management
- **Geofencing**: Block requests from specified countries
- **On-chain Integration**: Read contract state and calculate quotes (optional)
- **Security**: Rate limiting, CORS, helmet, input validation, JWT auth
- **Monitoring**: Structured logging with request IDs

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express 4+
- **Database**: MongoDB with Mongoose 7+
- **Authentication**: EIP-191 wallet signatures → JWT
- **Blockchain**: Viem for on-chain reads
- **Logging**: Pino with request correlation
- **Validation**: Zod schemas
- **Security**: Helmet, CORS, rate limiting

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB running locally or connection string
- (Optional) Smart contract deployed with ABI file

### Installation

```bash
# Clone and install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
nano .env

# Start development server
npm run dev

# Or start production server
npm start
```

### Environment Configuration

Required variables in `.env`:

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/presale-backend

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_TTL=7d

# Admin
OWNER_ADDRESS=0x1234567890123456789012345678901234567890

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Blockchain
CHAIN_ID=56
```

Optional variables:

```bash
# Blockchain (for on-chain features)
CHAIN_RPC_URL=https://bsc-dataseed1.binance.org
CHAIN_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890
CHAIN_ABI_PATH=./abi/presale.json

# Geofencing
BLOCK_COUNTRIES=US,CN,KP,IR,SY
USE_CF_GEO=false

# Referrals
REF_BASE_URL=https://yourapp.com/ref/
REF_CODE_LENGTH=8

# Logging
LOG_LEVEL=info
```

## API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Health Check

```bash
GET /api/v1/health
```

Response:
```json
{
  "ok": true,
  "data": {
    "status": "ok",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "uptime": 123.45,
    "database": "connected"
  }
}
```

### Email Management

#### Subscribe
```bash
POST /api/v1/email/subscribe
Content-Type: application/json

{
  "email": "user@example.com",
  "wallet": "0x1234..." // optional
}
```

#### Unsubscribe
```bash
DELETE /api/v1/email/unsubscribe
Content-Type: application/json

{
  "email": "user@example.com"
}
```

### Social Connections

#### Connect Social Accounts
```bash
POST /api/v1/social/connect
Content-Type: application/json

{
  "wallet": "0x1234567890123456789012345678901234567890",
  "twitter": "username",     // optional
  "telegram": "username",    // optional
  "discord": "username#1234" // optional
}
```

### Referral System

#### Register Referrer
```bash
POST /api/v1/referrals/register
Content-Type: application/json

{
  "referrer": "0x1234567890123456789012345678901234567890"
}
```

Response:
```json
{
  "ok": true,
  "data": {
    "code": "abc123",
    "link": "https://yourapp.com/ref/abc123",
    "existing": false
  }
}
```

#### Resolve Referral Code
```bash
GET /api/v1/referrals/resolve/abc123
```

#### Track Click
```bash
POST /api/v1/referrals/click
Content-Type: application/json

{
  "code": "abc123"
}
```

#### Attribute Purchase
```bash
POST /api/v1/referrals/attribute
Content-Type: application/json

{
  "buyer": "0x1234567890123456789012345678901234567890",
  "code": "abc123",
  "txHash": "0xabcd...", // optional
  "amountUsdtUnits": "1000000000" // USDT units (6 decimals)
}
```

### Admin Authentication

#### Get Challenge
```bash
POST /api/v1/admin/auth/challenge
Content-Type: application/json

{
  "address": "0x1234567890123456789012345678901234567890"
}
```

Response:
```json
{
  "ok": true,
  "data": {
    "nonce": "random-nonce",
    "message": "Wave Presale Admin Login\nAddress: 0x...\nNonce: random-nonce\nChainId: 56"
  }
}
```

#### Verify Signature
```bash
POST /api/v1/admin/auth/verify
Content-Type: application/json

{
  "address": "0x1234567890123456789012345678901234567890",
  "signature": "0x..."
}
```

### Admin Endpoints (Require Authentication)

#### Get Metrics
```bash
GET /api/v1/admin/metrics
Authorization: Bearer <jwt-token>
```

#### Get Referrals
```bash
GET /api/v1/admin/referrals?search=0x123&page=1&limit=20
Authorization: Bearer <jwt-token>
```

#### Update Blocklist
```bash
POST /api/v1/admin/blocklist
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "countries": ["US", "CN"]
}
```

### Blockchain Endpoints (Optional)

#### Get Sale State
```bash
GET /api/v1/chain/sale-state
```

#### Get Quote
```bash
GET /api/v1/chain/quote?kind=usdt&amount=1000000000
```

## Error Responses

All errors follow this format:

```json
{
  "ok": false,
  "message": "Error description",
  "code": "ERROR_CODE",
  "details": {} // optional
}
```

Common error codes:
- `VALIDATION_ERROR`: Invalid input data
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `GEO_BLOCKED`: Request from blocked country
- `NOT_FOUND`: Resource not found
- `UNAUTHORIZED`: Missing or invalid authentication
- `CHAIN_DISABLED`: Blockchain features not configured

## Security Features

### Rate Limiting
- Public reads: 60/min per IP
- Writes: 10/min per IP
- Admin auth: 5/min per IP with lockout
- Referral clicks: 10/min per IP+code

### Geofencing
- Configurable country blocking
- Supports Cloudflare geo headers
- Falls back to geoip-lite

### Authentication
- EIP-191 message signing
- JWT with HttpOnly cookies
- Owner-only admin access

### Input Validation
- Zod schema validation
- Address normalization
- SQL injection protection

## Deployment

### Production Setup

1. **Environment Variables**
```bash
NODE_ENV=production
PORT=3000
MONGO_URI=mongodb://your-mongo-cluster
JWT_SECRET=your-production-secret-256-bits
OWNER_ADDRESS=0xyour-admin-wallet
CORS_ORIGINS=https://yourapp.com
```

2. **Reverse Proxy (Nginx)**
```nginx
server {
    listen 80;
    server_name api.yourapp.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

3. **Process Management (PM2)**
```bash
npm install -g pm2
pm2 start src/server.js --name presale-backend
pm2 startup
pm2 save
```

4. **Systemd Service**
```ini
[Unit]
Description=Presale Backend
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=/path/to/presale-backend
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY src/ ./src/
COPY .env ./

EXPOSE 3000
CMD ["node", "src/server.js"]
```

### Database Indexes

The application automatically creates these indexes:

```javascript
// Email collection
{ email: 1 } // unique

// Social collection  
{ wallet: 1 } // unique

// Referral collection
{ code: 1 } // unique
{ referrer: 1 }

// Click collection
{ code: 1, timestamp: -1 }
{ code: 1, ip: 1, timestamp: -1 }

// Purchase collection
{ txHash: 1 } // unique, sparse
{ code: 1, timestamp: -1 }
{ timestamp: -1 }

// Nonce collection
{ expiresAt: 1 } // TTL index
{ address: 1 }
```

## Monitoring & Logging

### Log Format
```json
{
  "level": "info",
  "time": "2024-01-01T00:00:00.000Z",
  "pid": 12345,
  "hostname": "server",
  "requestId": "abc123",
  "msg": "GET /api/v1/health - 200"
}
```

### Log Rotation
```bash
# Using logrotate
/var/log/presale-backend/*.log {
    daily
    rotate 30
    compress
    delaycompress
    missingok
    notifempty
    create 0644 nodejs nodejs
    postrotate
        pm2 reload presale-backend
    endscript
}
```

### Health Monitoring
```bash
# Check health endpoint
curl http://localhost:3000/api/v1/health

# Check specific functionality
curl -X POST http://localhost:3000/api/v1/email/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

## Development

### Project Structure
```
src/
├── app.js              # Express app setup
├── server.js           # Server startup
├── config/
│   ├── db.js          # Database connection
│   └── env.js         # Environment validation
├── middleware/        # Express middleware
├── models/           # Mongoose schemas
├── routes/           # API route handlers
├── services/         # Business logic
├── utils/            # Helper functions
└── constants/        # Application constants
```

### Testing
```bash
# Install test dependencies
npm install --save-dev jest supertest

# Run tests
npm test

# Run with coverage
npm run test:coverage
```

### Code Style
```bash
# Install linting
npm install --save-dev eslint prettier

# Run linter
npm run lint

# Format code
npm run format
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   - Check `MONGO_URI` in `.env`
   - Ensure MongoDB is running
   - Check network connectivity

2. **Chain Features Disabled**
   - Set `CHAIN_CONTRACT_ADDRESS`, `CHAIN_ABI_PATH`, `CHAIN_RPC_URL`
   - Ensure ABI file exists and is valid JSON
   - Check RPC endpoint connectivity

3. **Rate Limiting Issues**
   - Check if behind reverse proxy
   - Verify `trust proxy` setting
   - Review rate limit configuration

4. **CORS Errors**
   - Add frontend domain to `CORS_ORIGINS`
   - Check protocol (http vs https)
   - Verify credentials setting

### Debug Mode
```bash
LOG_LEVEL=debug npm run dev
```

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
1. Check this README
2. Review error logs with request ID
3. Verify environment configuration
4. Test with curl commands above
