const { rateLimit } = require('express-rate-limit')

// Throttle authentication endpoints to blunt credential-stuffing / brute-force
// and accidental duplicate submits. Counts per IP.
//
// NOTE: this uses the default in-memory store, which is per-process. For a
// multi-instance deployment, back it with a shared store (e.g. rate-limit-redis)
// so the limit is enforced across instances.
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,                  // max auth attempts per IP per window
    standardHeaders: true,    // expose RateLimit-* headers
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
})

module.exports = { authLimiter }
