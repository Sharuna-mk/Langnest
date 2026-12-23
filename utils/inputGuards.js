// Pure checks for values that arrive in a request body. A value that is not a plain string
// (an object like {"$ne":null}, an array, a number) must never reach a database filter.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const USERNAME_PATTERN = /^[A-Za-z0-9_.]{3,30}$/

const isPlainString = (value, { max = 1000 } = {}) => typeof value === 'string' && value.length <= max

// Trimmed, lower-cased email, or '' when it is not a valid email string
const cleanEmail = (value) => {
  if (!isPlainString(value, { max: 254 + 64 })) return ''
  const email = value.trim().toLowerCase()
  return email.length <= 254 && EMAIL_PATTERN.test(email) ? email : ''
}

// Trimmed username, or '' when it does not fit the username rules
const cleanUsername = (value) => {
  if (!isPlainString(value, { max: 100 })) return ''
  const username = value.trim()
  return USERNAME_PATTERN.test(username) ? username : ''
}

module.exports = { EMAIL_PATTERN, USERNAME_PATTERN, isPlainString, cleanEmail, cleanUsername }
