function normalizeAddress(address) {
  if (!address || typeof address !== 'string') return null;
  return address.toLowerCase().trim();
}

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return null;
  return email.toLowerCase().trim();
}

function parseAmount(amount) {
  if (!amount) return '0';
  return String(amount).trim();
}

function sanitizeString(str) {
  if (!str || typeof str !== 'string') return '';
  return str.trim();
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true';
  }
  return false;
}

function parseInteger(value, defaultValue = 0) {
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

module.exports = {
  normalizeAddress,
  normalizeEmail,
  parseAmount,
  sanitizeString,
  parseBoolean,
  parseInteger
};
