const jwt = require('jsonwebtoken');
const env = require('../config/env');

function generateToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_TTL,
    issuer: 'presale-backend',
    audience: 'presale-admin'
  });
}

function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: 'presale-backend',
    audience: 'presale-admin'
  });
}

function createAdminToken(address) {
  return generateToken({
    sub: address,
    role: 'owner',
    iat: Math.floor(Date.now() / 1000)
  });
}

module.exports = {
  generateToken,
  verifyToken,
  createAdminToken
};
