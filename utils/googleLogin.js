// Google sign-in. The browser sends only Google's signed ID token; the email, name and picture come
// from the token after Google's signature is checked, never from the request body.
// Everything that touches the network or database is passed in, so the logic can be tested alone.
const { isPlainString } = require('./inputGuards')

const USERNAME_ALLOWED = /[^A-Za-z0-9_.]/g

// "Ada Lovelace" -> "Ada_Lovelace"; padded and cut so it always fits the username rules
const usernameFromName = (name, email) => {
  const base = String(name || String(email || '').split('@')[0] || 'user').trim().replace(USERNAME_ALLOWED, '_').replace(/_+/g, '_')
  let username = base.slice(0, 30)
  if (username.length < 3) username = `${username}user`.slice(0, 30)
  return username
}

const randomSuffix = () => String(Math.floor(1000 + Math.random() * 9000))

/**
 * @param {object}   deps
 * @param {Function} deps.verify          (idToken) => payload, throws when the token is not valid
 * @param {Function} deps.findByEmail     (email) => user or null (case-insensitive)
 * @param {Function} deps.usernameTaken   (username) => boolean
 * @param {Function} deps.createUser      ({ username, email, profile }) => user
 * @param {Function} deps.issueToken      (user, req) => token
 * @param {Function} [deps.takeOverUnverified] (user) => user, called for an existing account whose email was never verified
 * @param {string}   [deps.clientId]      GOOGLE_CLIENT_ID; sign-in is refused when it is missing
 */
const createGoogleLogin = (deps) => async (req, res) => {
  const credential = req.body?.credential
  if (!isPlainString(credential, { max: 5000 }) || !credential) {
    return res.status(400).json({ message: 'A Google credential is required' })
  }
  if (!deps.clientId) {
    console.error('Google sign-in is off: GOOGLE_CLIENT_ID is not set')
    return res.status(500).json({ message: 'Google sign-in is not available right now.' })
  }

  let payload
  try {
    payload = await deps.verify(credential)
  } catch (error) {
    console.error('Google token rejected:', error.message)
    return res.status(401).json({ message: 'Google sign-in failed. Please try again.' })
  }
  if (!payload || payload.email_verified !== true || !isPlainString(payload.email, { max: 254 }) || !payload.email) {
    return res.status(401).json({ message: 'Your Google email is not verified.' })
  }

  try {
    const email = payload.email.trim().toLowerCase()
    let user = await deps.findByEmail(email)

    if (user) {
      if (deps.takeOverUnverified && user.emailVerified === false) user = await deps.takeOverUnverified(user)
    } else {
      let username = usernameFromName(payload.name, email)
      for (let attempt = 0; attempt < 8 && await deps.usernameTaken(username); attempt += 1) {
        username = `${usernameFromName(payload.name, email).slice(0, 25)}_${randomSuffix()}`
      }
      user = await deps.createUser({ username, email, profile: typeof payload.picture === 'string' ? payload.picture : '' })
      const token = await deps.issueToken(user, req)
      return res.status(200).json({ newUser: user, token })
    }

    if (user.isSuspended) return res.status(403).json({ message: 'This account is suspended' })
    const token = await deps.issueToken(user, req)
    return res.status(200).json({ existingUser: user, token })
  } catch (error) {
    console.error('googleLogin failed:', error.message)
    return res.status(500).json({ message: 'Something went wrong. Try again.' })
  }
}

module.exports = { createGoogleLogin, usernameFromName }
