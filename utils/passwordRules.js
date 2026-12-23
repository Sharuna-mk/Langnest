// The password rules, shared by Settings (change password) and the forgot-password reset

const PASSWORD_MIN = 8
const PASSWORD_MAX = 128

// '' when the password is fine, otherwise the problem in words
const passwordProblem = (password) => {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters`
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters`
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return 'Use both upper and lower case letters'
  if (!/\d/.test(password)) return 'Include at least one number'
  return ''
}

module.exports = { PASSWORD_MIN, PASSWORD_MAX, passwordProblem }
