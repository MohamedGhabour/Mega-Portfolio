import rateLimit from 'express-rate-limit'

const baseOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }) => {
    res.status(429).json({
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests, please try again later' },
    })
  },
}

export const rateLimiter = {
  global: rateLimit({ ...baseOptions, windowMs: 60_000, max: 100 }),
  auth: rateLimit({ ...baseOptions, windowMs: 15 * 60_000, max: 10 }),
  contact: rateLimit({ ...baseOptions, windowMs: 60 * 60_000, max: 5 }),
  booking: rateLimit({ ...baseOptions, windowMs: 60 * 60_000, max: 10 }),
  upload: rateLimit({ ...baseOptions, windowMs: 60_000, max: 20 }),
}
