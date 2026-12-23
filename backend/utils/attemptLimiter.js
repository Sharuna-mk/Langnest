// Counts failed attempts per key in memory (one server process), e.g. wrong passwords per user.
const createAttemptLimiter = ({ max, windowMs }) => {
  const attempts = new Map()

  const live = (key) => {
    const entry = attempts.get(key)
    if (entry && entry.resetAt <= Date.now()) {
      attempts.delete(key)
      return null
    }
    return entry
  }

  // Seconds until the key may try again, or 0 when it may try now
  const retryAfter = (key) => {
    const entry = live(key)
    return entry && entry.count >= max ? Math.ceil((entry.resetAt - Date.now()) / 1000) : 0
  }

  const fail = (key) => {
    const entry = live(key)
    if (entry) entry.count += 1
    else attempts.set(key, { count: 1, resetAt: Date.now() + windowMs })
  }

  const clear = (key) => attempts.delete(key)

  // Forget finished windows now and then so the map can't grow without end
  const sweep = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key)
  }, windowMs)
  sweep.unref()

  return { retryAfter, fail, clear }
}

module.exports = { createAttemptLimiter }
