function successResponse(data, message = null) {
  const response = { ok: true };
  if (data !== undefined) response.data = data;
  if (message) response.message = message;
  return response;
}

function errorResponse(message, code = null, details = null) {
  const response = { ok: false, message };
  if (code) response.code = code;
  if (details) response.details = details;
  return response;
}

module.exports = {
  successResponse,
  errorResponse
};
