import rateLimit from 'express-rate-limit';

const getClientIp = (req: any): string => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  const fwdHeader = req.headers['forwarded'];
  if (typeof fwdHeader === 'string') {
    const match = fwdHeader.match(/for="?([^;",]+)"?/i);
    if (match) return match[1];
  }
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
};

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // max 30 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: getClientIp,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
  },
});

export const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  validate: false,
  keyGenerator: getClientIp,
  message: {
    success: false,
    error: 'Rate Limit Exceeded',
    message: 'High request frequency detected. Please ease request rate.',
  },
});

