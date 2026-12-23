// Sign-in sessions and the token checks shared by REST, admin and socket auth.
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const Session = require('../models/sessionModel')
const User = require('../models/userModel')
const socketManager = require('../config/socketManager')

// How often a session's "last active" time is written, at most
const TOUCH_EVERY_MS = 5 * 60 * 1000
// The password Google sign-in gives new accounts (see Auth.jsx and userController.googleLogin)
const GOOGLE_PLACEHOLDER = 'googleUser'

class AuthError extends Error {
  constructor(message) {
    super(message)
    this.status = 401
  }
}

const clientIp = (req) => String(req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, '').slice(0, 64)

const startSession = (user, req) => Session.create({
  user: user._id,
  userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
  ip: clientIp(req)
})

// Signs a token tied to a new session for this device
const issueToken = async (user, req) => {
  const session = await startSession(user, req)
  return jwt.sign(
    { id: String(user._id), userMail: user.email, role: user.role, sid: String(session._id) },
    process.env.JWTKEY,
    { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
  )
}

// Throws AuthError when the token no longer stands for a live session
const checkPayload = async (payload) => {
  if (!payload || !mongoose.isValidObjectId(payload.id)) throw new AuthError('Authentication failed')

  if (payload.sid !== undefined) {
    if (!mongoose.isValidObjectId(payload.sid)) throw new AuthError('Authentication failed')
    const session = await Session.findOne({ _id: payload.sid, user: payload.id }).select('revokedAt lastSeenAt').lean()
    if (!session || session.revokedAt) throw new AuthError('Session ended')
    if (Date.now() - new Date(session.lastSeenAt).getTime() > TOUCH_EVERY_MS) {
      Session.updateOne({ _id: payload.sid }, { $set: { lastSeenAt: new Date() } })
        .catch((error) => console.error('Could not update session activity:', error.message))
    }
    return
  }

  // Tokens signed before sessions existed: valid until the password changes
  const user = await User.findById(payload.id).select('passwordChangedAt').lean()
  if (!user) throw new AuthError('Session ended')
  if (user.passwordChangedAt && (payload.iat || 0) * 1000 < new Date(user.passwordChangedAt).getTime()) {
    throw new AuthError('Session ended')
  }
}

// Verifies the signature and the session; resolves to the token's payload
const verifyToken = async (token) => {
  let payload
  try {
    payload = jwt.verify(token, process.env.JWTKEY)
  } catch {
    throw new AuthError('Authentication failed')
  }
  await checkPayload(payload)
  return payload
}

// Drops live sockets that belong to sessions that just ended
const disconnectSessions = (sessionIds) => {
  const io = socketManager.getIO()
  if (!io || sessionIds.length === 0) return
  const ended = new Set(sessionIds.map(String))
  for (const socket of io.sockets.sockets.values()) {
    if (ended.has(String(socket.user?.sid))) socket.disconnect(true)
  }
}

// Ends every session of a user except `keepId`; resolves to the ended ids
const endSessions = async (userId, keepId) => {
  const filter = { user: userId, revokedAt: null }
  if (keepId) filter._id = { $ne: keepId }
  const sessions = await Session.find(filter).select('_id').lean()
  const ids = sessions.map((session) => session._id)
  if (ids.length) {
    await Session.updateMany({ _id: { $in: ids } }, { $set: { revokedAt: new Date() } })
    disconnectSessions(ids)
  }
  return ids
}

// False for Google accounts that never set a password of their own
const hasOwnPassword = async (user) => {
  if (!user.password) return false
  try {
    return !(await bcrypt.compare(GOOGLE_PLACEHOLDER, user.password))
  } catch {
    return true
  }
}

// "Chrome on Windows" from a user-agent string
const describeDevice = (userAgent = '') => {
  const ua = String(userAgent)
  const browser = [
    [/Edg(A|iOS)?\//, 'Edge'],
    [/OPR\/|Opera/, 'Opera'],
    [/SamsungBrowser\//, 'Samsung Internet'],
    [/Firefox\/|FxiOS\//, 'Firefox'],
    [/Chrome\/|CriOS\//, 'Chrome'],
    [/Version\/[\d.]+.*Safari\//, 'Safari']
  ].find(([pattern]) => pattern.test(ua))?.[1]
  const system = [
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, 'Android'],
    [/Windows/, 'Windows'],
    [/CrOS/, 'ChromeOS'],
    [/Mac OS X|Macintosh/, 'macOS'],
    [/Linux/, 'Linux']
  ].find(([pattern]) => pattern.test(ua))?.[1]
  if (!browser) return system ? `Browser on ${system}` : 'Unknown device'
  return system ? `${browser} on ${system}` : browser
}

module.exports = {
  AuthError,
  GOOGLE_PLACEHOLDER,
  issueToken,
  verifyToken,
  endSessions,
  disconnectSessions,
  hasOwnPassword,
  describeDevice
}
