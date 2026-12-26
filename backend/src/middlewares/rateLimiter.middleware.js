/**
 * SKINNOVA - Clinical Grade Rate Limiter
 * Guards GPU inference endpoints and WebRTC signaling from brute-force floods.
 */
const requestBuckets = new Map();

function rateLimiter({ windowMs = 60 * 1000, maxRequests = 60 } = {}) {
  return (req, res, next) => {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();

    if (!requestBuckets.has(ip)) {
      requestBuckets.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const bucket = requestBuckets.get(ip);
    if (now > bucket.resetTime) {
      bucket.count = 1;
      bucket.resetTime = now + windowMs;
      return next();
    }

    bucket.count += 1;
    if (bucket.count > maxRequests) {
      return res.status(429).json({
        success: false,
        error_code: 'RATE_LIMIT_EXCEEDED',
        message: `Too many requests from IP ${ip}. Please slow down to preserve clinical server bandwidth.`,
        retryAfterMs: bucket.resetTime - now
      });
    }

    next();
  };
}

module.exports = {
  rateLimiter
};
