/**
 * SKINNOVA - Central Clinical Error Handler
 * Sanitizes stack traces, returns standard medical error envelopes, and prevents data leakages.
 */
function errorHandler(err, req, res, next) {
  console.error('[Skinnova Error Handler]', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method
  });

  const statusCode = err.statusCode || 500;
  const errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';

  res.status(statusCode).json({
    success: false,
    error_code: errorCode,
    message: err.message || 'An unexpected clinical server error occurred.',
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === 'development' && { debug_stack: err.stack })
  });
}

module.exports = {
  errorHandler
};
