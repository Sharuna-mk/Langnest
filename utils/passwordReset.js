// Pure helpers for the password reset link (no database needed, so they can be tested alone)
const crypto = require('crypto')

const TOKEN_LIFETIME_MS = 60 * 60 * 1000

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex')

// The token goes in the email; only its hash is stored, so a leaked database can't be used to reset accounts
const createResetToken = (now = Date.now()) => {
  const token = crypto.randomBytes(32).toString('hex')
  return { token, hash: hashToken(token), expiresAt: new Date(now + TOKEN_LIFETIME_MS) }
}

const isTokenUsable = (storedHash, storedExpires, token, now = Date.now()) => {
  if (typeof token !== 'string' || !token || typeof storedHash !== 'string' || !storedHash || !storedExpires) return false
  const expires = new Date(storedExpires).getTime()
  if (Number.isNaN(expires) || expires <= now) return false
  const given = Buffer.from(hashToken(token), 'hex')
  const stored = Buffer.from(storedHash, 'hex')
  if (given.length !== stored.length || given.length === 0) return false
  return crypto.timingSafeEqual(given, stored)
}

module.exports = { TOKEN_LIFETIME_MS, hashToken, createResetToken, isTokenUsable }
