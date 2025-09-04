const { nanoid } = require('nanoid');

function requestIdMiddleware(req, res, next) {
  const requestId = nanoid(8);
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

module.exports = requestIdMiddleware;
