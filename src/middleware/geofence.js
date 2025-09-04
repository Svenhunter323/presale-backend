const geoip = require('geoip-lite');
const env = require('../config/env');
const { getClientIp } = require('../utils/ip');
const { errorResponse } = require('../utils/response');

function geofenceMiddleware(req, res, next) {
  try {
    let country = null;
    let ip = null;

    // Get country from Cloudflare headers if enabled
    if (env.USE_CF_GEO && req.headers['cf-ipcountry']) {
      country = req.headers['cf-ipcountry'].toUpperCase();
      ip = req.headers['cf-connecting-ip'] || req.ip;
    } else {
      // Use geoip-lite with extracted IP
      ip = getClientIp(req);
      const geo = geoip.lookup(ip);
      country = geo ? geo.country : null;
    }

    // Store geo info in request for later use
    req.geo = { country, ip };

    // Check if country is blocked
    if (country && env.BLOCK_COUNTRIES.includes(country)) {
      return res.status(451).json(errorResponse(
        'Not available in your region',
        'GEO_BLOCKED',
        { country }
      ));
    }

    next();
  } catch (error) {
    // Log error but don't block request if geolocation fails
    req.geo = { country: null, ip: getClientIp(req) };
    next();
  }
}

module.exports = geofenceMiddleware;
