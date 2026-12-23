// Settings: password, signed-in devices, notification preferences and deleting the account.
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('../models/userModel')
const Session = require('../models/sessionModel')
const { endSessions, disconnectSessions, hasOwnPassword, describeDevice, issueToken } = require('../utils/auth')
const { createAttemptLimiter } = require('../utils/attemptLimiter')
const { deleteAccount } = require('../utils/deleteAccount')
const { passwordProblem } = require('../utils/passwordRules')

const NOTIFICATION_FIELDS = ['notifyComments', 'notifyReplies', 'notifyLikes']

// Wrong current passwords: 5 per user per 15 minutes, for both password change and delete
const wrongPasswords = createAttemptLimiter({ max: 5, windowMs: 15 * 60 * 1000 })

const tooManyTries = (res, seconds) => {
  res.set('Retry-After', String(seconds))
  return res.status(429).json({ message: `Too many wrong passwords. Try again in ${Math.ceil(seconds / 60)} minutes.` })
}

// Checks the password the user typed. Sends the error response and resolves to false when it fails.
const confirmPassword = async (req, res, user, password) => {
  const key = String(user._id)
  const wait = wrongPasswords.retryAfter(key)
  if (wait) {
    tooManyTries(res, wait)
    return false
  }
  if (typeof password !== 'string' || !password || !(await user.matchPassword(password))) {
    wrongPasswords.fail(key)
    res.status(400).json({ message: 'Your current password is wrong', field: 'currentPassword' })
    return false
  }
  wrongPasswords.clear(key)
  return true
}

const findUser = async (req, res) => {
  const user = await User.findById(req.payload.id)
  if (!user) res.status(404).json({ message: 'User not found' })
  return user
}

const fail = (res, where, error) => {
  console.error(`${where} failed:`, error)
  return res.status(500).json({ message: 'Something went wrong. Try again.' })
}

// GET /api/me/security
exports.getSecurity = async (req, res) => {
  try {
    const user = await findUser(req, res)
    if (!user) return
    res.status(200).json({ hasPassword: await hasOwnPassword(user), passwordChangedAt: user.passwordChangedAt || null })
  } catch (error) {
    fail(res, 'getSecurity', error)
  }
}

// PUT /api/me/password { currentPassword, newPassword }
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {}
    const problem = passwordProblem(newPassword)
    if (problem) return res.status(400).json({ message: problem, field: 'newPassword' })

    const user = await findUser(req, res)
    if (!user) return
    // Google accounts without a password of their own may set one without the old one
    if (await hasOwnPassword(user)) {
      if (!(await confirmPassword(req, res, user, currentPassword))) return
      if (await user.matchPassword(newPassword)) {
        return res.status(400).json({ message: 'Choose a password you are not using now', field: 'newPassword' })
      }
    }

    const hash = await bcrypt.hash(newPassword, await bcrypt.genSalt(10))
    // updateOne, not save(): the schema's save hook would hash the hash again
    await User.updateOne({ _id: user._id }, { $set: { password: hash, passwordChangedAt: new Date() } })
    const ended = await endSessions(user._id, req.payload.sid)
    // A token from before sessions existed stops working once the password changes,
    // so this device gets a new one and stays signed in
    const token = req.payload.sid ? undefined : await issueToken(user, req)
    res.status(200).json({ message: 'Password updated', endedSessions: ended.length, token })
  } catch (error) {
    fail(res, 'changePassword', error)
  }
}

// PUT /api/me/notifications { notifyComments?, notifyReplies?, notifyLikes? }
exports.updateNotifications = async (req, res) => {
  try {
    const body = req.body || {}
    const changes = {}
    for (const field of NOTIFICATION_FIELDS) {
      if (body[field] === undefined) continue
      if (typeof body[field] !== 'boolean') return res.status(400).json({ message: `${field} must be true or false` })
      changes[field] = body[field]
    }
    if (!Object.keys(changes).length) return res.status(400).json({ message: 'Nothing to change' })

    const user = await User.findByIdAndUpdate(req.payload.id, { $set: changes }, { returnDocument: 'after' })
      .select(NOTIFICATION_FIELDS.join(' '))
      .lean()
    if (!user) return res.status(404).json({ message: 'User not found' })
    const preferences = Object.fromEntries(NOTIFICATION_FIELDS.map((field) => [field, user[field] !== false]))
    res.status(200).json({ message: 'Saved', preferences })
  } catch (error) {
    fail(res, 'updateNotifications', error)
  }
}

// GET /api/sessions
exports.listSessions = async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.payload.id, revokedAt: null })
      .sort({ lastSeenAt: -1 })
      .lean()
    res.status(200).json({
      sessions: sessions.map((session) => ({
        _id: session._id,
        device: describeDevice(session.userAgent),
        lastSeenAt: session.lastSeenAt,
        createdAt: session.createdAt,
        current: String(session._id) === String(req.payload.sid)
      }))
    })
  } catch (error) {
    fail(res, 'listSessions', error)
  }
}

// DELETE /api/sessions/:id
exports.revokeSession = async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: 'Invalid session ID' })
    if (String(id) === String(req.payload.sid)) {
      return res.status(400).json({ message: 'Use Log out to end this session' })
    }
    const session = await Session.findOneAndUpdate(
      { _id: id, user: req.payload.id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    )
    if (!session) return res.status(404).json({ message: 'Session not found' })
    disconnectSessions([session._id])
    res.status(200).json({ message: 'Signed out of that device' })
  } catch (error) {
    fail(res, 'revokeSession', error)
  }
}

// DELETE /api/sessions: every session except this one
exports.revokeOtherSessions = async (req, res) => {
  try {
    const ended = await endSessions(req.payload.id, req.payload.sid)
    res.status(200).json({ message: 'Signed out of other devices', count: ended.length })
  } catch (error) {
    fail(res, 'revokeOtherSessions', error)
  }
}

// POST /api/logout
exports.logout = async (req, res) => {
  try {
    if (req.payload.sid) {
      await Session.updateOne({ _id: req.payload.sid, user: req.payload.id, revokedAt: null }, { $set: { revokedAt: new Date() } })
      disconnectSessions([req.payload.sid])
    }
    res.status(200).json({ message: 'Logged out' })
  } catch (error) {
    fail(res, 'logout', error)
  }
}

// DELETE /api/me { confirm: 'delete', password? }
exports.deleteMe = async (req, res) => {
  try {
    const { confirm, password } = req.body || {}
    if (typeof confirm !== 'string' || confirm.trim().toLowerCase() !== 'delete') {
      return res.status(400).json({ message: 'Type delete to confirm', field: 'confirm' })
    }
    const user = await findUser(req, res)
    if (!user) return
    if (await hasOwnPassword(user)) {
      if (!(await confirmPassword(req, res, user, password))) return
    }

    const sessions = await Session.find({ user: user._id }).select('_id').lean()
    await deleteAccount(user._id)
    disconnectSessions(sessions.map((session) => session._id))
    res.status(200).json({ message: 'Your account was deleted' })
  } catch (error) {
    fail(res, 'deleteMe', error)
  }
}
