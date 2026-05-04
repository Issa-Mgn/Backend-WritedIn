import { env } from '../config/env.js';

const buckets = new Map();

const getClientKey = (req) => {
  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim();
  }

  return req.ip || req.socket.remoteAddress || 'unknown';
};

export const rateLimitMiddleware = (req, res, next) => {
  const now = Date.now();
  const key = getClientKey(req);
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + env.rateLimit.windowMs,
    });
    next();
    return;
  }

  current.count += 1;

  if (current.count > env.rateLimit.maxRequests) {
    const retryAfterSeconds = Math.ceil((current.resetAt - now) / 1000);
    res.set('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      success: false,
      error: 'Trop de requêtes. Réessaie dans quelques instants.',
      retryAfterSeconds,
    });
    return;
  }

  next();
};

setInterval(() => {
  const now = Date.now();

  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}, env.rateLimit.windowMs).unref();
