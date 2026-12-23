// Shared data and rules for the Settings page. The rules mirror the server's checks.

export const LANGUAGES = [
  { value: 'javascript', name: 'JavaScript' },
  { value: 'python', name: 'Python' },
  { value: 'java', name: 'Java' }
]

export const languageName = (value) => LANGUAGES.find((language) => language.value === value)?.name || ''

export const THEMES = [
  { value: 'light', label: 'Light', note: 'Always light' },
  { value: 'dark', label: 'Dark', note: 'Always dark' },
  { value: 'system', label: 'System', note: "Match your device's setting" }
]
export const SIZES = [
  { value: 'small', label: 'Small', note: 'Fits more on the screen' },
  { value: 'default', label: 'Default', note: 'Recommended' },
  { value: 'large', label: 'Large', note: 'Easier to read' }
]
export const labelOf = (options, value) => options.find((option) => option.value === value)?.label || ''

// Older forms saved a missing value as the text "undefined"
export const cleanText = (value) => (typeof value === 'string' && value !== 'undefined' && value !== 'null' ? value : '')

export const BIO_MAX = 160
const USERNAME_PATTERN = /^[A-Za-z0-9_.]{3,30}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Only changed fields are checked, like the server does
export const profileErrors = (draft, saved) => {
  const errors = {}
  const username = draft.username.trim()
  const email = draft.email.trim()
  if (username !== saved.username && !USERNAME_PATTERN.test(username)) {
    errors.username = 'Username must be 3 to 30 letters, numbers, _ or .'
  }
  if (email.toLowerCase() !== saved.email.toLowerCase() && (email.length > 254 || !EMAIL_PATTERN.test(email))) {
    errors.email = 'Enter a valid email address'
  }
  if (draft.bio.trim() !== saved.bio && draft.bio.trim().length > BIO_MAX) {
    errors.bio = `Bio can be up to ${BIO_MAX} characters`
  }
  return errors
}

export const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024

// The server's password rules, in the order the checklist shows them
export const PASSWORD_RULES = ['At least 8 characters', 'Upper and lower case letters', 'At least one number']
export const passwordChecks = (password) => [
  password.length >= 8,
  /[a-z]/.test(password) && /[A-Z]/.test(password),
  /\d/.test(password)
]
export const passwordIsValid = (password) => password.length <= 128 && passwordChecks(password).every(Boolean)

// "Active now" or "Last active 2 days ago"
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
export const lastActive = (date) => {
  const seconds = Math.round((new Date(date).getTime() - Date.now()) / 1000)
  if (!Number.isFinite(seconds) || seconds > -120) return 'Active now'
  const steps = [[60, 'second'], [60, 'minute'], [24, 'hour'], [30, 'day'], [12, 'month'], [Infinity, 'year']]
  let value = seconds
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return `Last active ${relative.format(Math.round(value), unit)}`
    value /= size
  }
  return 'Last active a while ago'
}

export const formatDate = (date) => new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(date))

// The status, message and field of an API reply (commonAPI returns axios errors instead of throwing)
export const replyOf = (response) => {
  const status = response?.status ?? response?.response?.status ?? 0
  const data = response?.data ?? response?.response?.data
  const message = typeof data === 'string' ? data : data?.message
  return { status, data, message: message || '', field: data?.field }
}

// Keeps the stored user in step so the rest of the app shows the change
export const saveUserDetails = (patch) => {
  try {
    const current = JSON.parse(sessionStorage.getItem('userDetails') || '{}')
    sessionStorage.setItem('userDetails', JSON.stringify({ ...current, ...patch }))
  } catch {
    sessionStorage.setItem('userDetails', JSON.stringify(patch))
  }
}
