class AppError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

function sendSuccess(res, data = null, message = undefined, statusCode = 200) {
  const payload = { success: true, data };
  if (message !== undefined && message !== null) {
    payload.message = message;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, error = 'Internal server error', statusCode = 500, data = null) {
  return res.status(statusCode).json({
    success: false,
    data,
    error,
  });
}

module.exports = {
  AppError,
  sendSuccess,
  sendError,
};
