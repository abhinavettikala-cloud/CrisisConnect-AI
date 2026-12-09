const env = require('../config/env');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err && err.isOperational) {
    return sendError(res, err.message, err.statusCode || 500);
  }

  if (err && err.name === 'ValidationError') {
    const msg = Object.values(err.errors || {})
      .map((e) => e.message)
      .join('; ');
    return sendError(res, msg || 'Database validation error', 400);
  }

  if (err && err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {}).join(', ') || 'resource';
    return sendError(res, `Duplicate value for ${fields}.`, 409);
  }

  if (err && err.name === 'CastError') {
    return sendError(res, `Invalid identifier format for ${err.path || 'id'}.`, 400);
  }

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 'Malformed JSON request body.', 400);
  }

  if (env.nodeEnv !== 'production') {
    console.error('[ErrorHandler]', err);
  } else {
    console.error('[ErrorHandler]', err?.message || 'Unhandled server error');
  }

  const message =
    env.nodeEnv === 'production'
      ? 'Internal server error'
      : err?.message || 'Internal server error';

  return sendError(res, message, err?.statusCode || 500);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
