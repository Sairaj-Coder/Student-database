const logger = require('../utils/logger');

/**
 * Central Express error handler — returns JSON and logs server errors.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (status >= 500) {
    logger.error('request_failed', { path: req.path, err: message, stack: err.stack });
  }
  res.status(status).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { detail: err.stack }),
  });
}

function notFound(req, res) {
  res.status(404).json({ success: false, error: 'Not found' });
}

module.exports = { errorHandler, notFound };
