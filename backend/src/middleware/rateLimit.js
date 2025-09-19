import rateLimit from 'express-rate-limit';

// General limiter template
function makeLimiter({ windowMs, max, message }){
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: typeof message === 'string' ? { error: message } : message
  });
}

export const recommendLimiter = makeLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: 'Too many recommendation requests. Please slow down.'
});

export const uploadLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Too many upload requests. Please try again later.'
});

export const interviewLimiter = makeLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'Too many interview actions. Please slow down.'
});
