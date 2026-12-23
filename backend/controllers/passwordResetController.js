// Forgot password: email a reset link, check it, and set the new password.
const bcrypt = require('bcryptjs')
const User = require('../models/userModel')
const { endSessions } = require('../utils/auth')
const { createAttemptLimiter } = require('../utils/attemptLimiter')
const { sendPasswordResetEmail } = require('../utils/emailService')
const { escapeRegex } = require('../utils/peopleSearch')
const { createResetToken, hashToken, isTokenUsable } = require('../utils/passwordReset')
const { passwordProblem } = require('../utils/passwordRules')

const HOUR = 60 * 60 * 1000
// Every request counts, not only failures: this is what stops someone mailing a stranger over and over
const perEmail = createAttemptLimiter({ max: 5, windowMs: HOUR })
const perIpForgot = createAttemptLimiter({ max: 20, windowMs: HOUR })
const perIpReset = createAttemptLimiter({ max: 10, windowMs: HOUR })

const SENT = "If an account exists for that email, we've sent a reset link."
const BAD_LINK = 'This reset link is invalid or has expired.'
const TOO_MANY = 'Too many requests. Try again later.'

const clientIp = (req) => String(req.ip || req.socket?.remoteAddress || 'unknown')

// 64 hex characters, or nothing: stops odd values reaching the database
const cleanToken = (value) => (typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) ? value : '')

const findByToken = async (token) => {
  const hash = hashToken(token)
  const user = await User.findOne({ resetPasswordToken: hash, resetPasswordExpires: { $gt: new Date() } })
    .select('+resetPasswordToken +resetPasswordExpires')
  return user && isTokenUsable(user.resetPasswordToken, user.resetPasswordExpires, token) ? user : null
}

// POST /api/forgot-password { email }
exports.forgotPassword = async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' })
  }

  const ip = clientIp(req)
  const blocked = perEmail.retryAfter(email) || perIpForgot.retryAfter(ip)
  perEmail.fail(email)
  perIpForgot.fail(ip)
  if (blocked) {
    res.set('Retry-After', String(blocked))
    return res.status(429).json({ message: TOO_MANY })
  }

  try {
    // Same email in any letter case: sign-up and login store and compare it as typed
    const user = await User.findOne({ email: new RegExp(`^${escapeRegex(email)}$`, 'i') }).select('_id email')
    if (user) {
      const { token, hash, expiresAt } = createResetToken()
      await User.updateOne({ _id: user._id }, { $set: { resetPasswordToken: hash, resetPasswordExpires: expiresAt } })
      // Not awaited: the answer must not depend on whether an account (and a mail server call) was involved
      sendPasswordResetEmail(user.email, token).catch((error) => {
        console.error('Password reset email failed:', error.message)
      })
    }
  } catch (error) {
    console.error('forgotPassword failed:', error.message)
  }
  // The same answer for every valid email, including when something failed behind the scenes
  return res.status(200).json({ message: SENT })
}

// GET /api/reset-password/:token
exports.checkResetToken = async (req, res) => {
  const token = cleanToken(req.params.token)
  if (!token) return res.status(400).json({ valid: false, message: BAD_LINK })
  try {
    const user = await findByToken(token)
    if (!user) return res.status(400).json({ valid: false, message: BAD_LINK })
    return res.status(200).json({ valid: true })
  } catch (error) {
    console.error('checkResetToken failed:', error.message)
    return res.status(500).json({ message: 'Something went wrong. Try again.' })
  }
}

// POST /api/reset-password/:token { password }
exports.resetPassword = async (req, res) => {
  const ip = clientIp(req)
  const wait = perIpReset.retryAfter(ip)
  perIpReset.fail(ip)
  if (wait) {
    res.set('Retry-After', String(wait))
    return res.status(429).json({ message: TOO_MANY })
  }

  const problem = passwordProblem(req.body?.password)
  if (problem) return res.status(400).json({ message: problem, field: 'password' })

  const token = cleanToken(req.params.token)
  if (!token) return res.status(400).json({ message: BAD_LINK })

  try {
    const user = await findByToken(token)
    if (!user) return res.status(400).json({ message: BAD_LINK })

    const hash = await bcrypt.hash(req.body.password, await bcrypt.genSalt(10))
    // updateOne, not save(): the schema's save hook would hash the hash again
    const result = await User.updateOne(
      { _id: user._id, resetPasswordToken: hashToken(token) },
      { $set: { password: hash, passwordChangedAt: new Date() }, $unset: { resetPasswordToken: '', resetPasswordExpires: '' } }
    )
    // A second request with the same link got here first
    if (!result.modifiedCount) return res.status(400).json({ message: BAD_LINK })

    // Whoever knew the old password is signed out everywhere
    await endSessions(user._id)
    return res.status(200).json({ message: 'Password updated. You can now sign in.' })
  } catch (error) {
    console.error('resetPassword failed:', error.message)
    return res.status(500).json({ message: 'Something went wrong. Try again.' })
  }
}
