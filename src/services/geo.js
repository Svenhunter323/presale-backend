const geoip = require('geoip-lite');
const env = require('../config/env');
const { getClientIp } = require('../utils/ip');

function getCountryFromRequest(req) {
  let country = null;
  let ip = null;

  // Use Cloudflare headers if enabled and available
  if (env.USE_CF_GEO && req.headers['cf-ipcountry']) {
    country = req.headers['cf-ipcountry'].toUpperCase();
    ip = req.headers['cf-connecting-ip'] || getClientIp(req);
  } else {
    // Use geoip-lite with extracted IP
    ip = getClientIp(req);
    const geo = geoip.lookup(ip);
    country = geo ? geo.country : null;
  }

  return { country, ip };
}

function isCountryBlocked(country) {
  if (!country) return false;
  return env.BLOCK_COUNTRIES.includes(country.toUpperCase());
}

module.exports = {
  getCountryFromRequest,
  isCountryBlocked
};
