import rateLimit from 'express-rate-limit';

const createLimiter = (windowMs: number, max: number, message: string) =>
  rateLimit({ windowMs, max, message: { error: message }, standardHeaders: true, legacyHeaders: false });

export const rateLimiter = {
  general: createLimiter(15 * 60 * 1000, 100, 'Too many requests'),
  auth: createLimiter(15 * 60 * 1000, 10, 'Too many auth attempts'),
  ai: createLimiter(60 * 1000, 20, 'AI rate limit exceeded'),
  upload: createLimiter(60 * 60 * 1000, 10, 'Upload limit exceeded'),
};