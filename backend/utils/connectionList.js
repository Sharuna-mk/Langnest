// Pure helpers for listing a user's connections (no database needed, so they can be tested alone)

const PAGE_SIZE = 30
const MAX_SCAN = 2000

// The person on the other side of a connection
const otherUserId = (connection, userId) =>
  String(connection.requester) === String(userId) ? String(connection.recipient) : String(connection.requester)

// Ids of the other people in the order given, without repeats and without anyone in `hidden`
const orderedOtherIds = (connections, userId, hidden = new Set()) => {
  const seen = new Set()
  const ids = []
  for (const connection of connections) {
    const id = otherUserId(connection, userId)
    if (id === String(userId) || seen.has(id) || hidden.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  return ids
}

// 1-based page of a list
const pageOf = (items, page = 1, size = PAGE_SIZE) => {
  const safePage = Math.max(1, Math.floor(Number(page)) || 1)
  const start = (safePage - 1) * size
  return { items: items.slice(start, start + size), page: safePage, hasMore: start + size < items.length }
}

// Only these fields ever leave the server
const toConnectionPerson = (user) => ({
  _id: user._id,
  username: user.username,
  profile: user.profile || '',
  selectedLanguage: user.selectedLanguage || ''
})

module.exports = { PAGE_SIZE, MAX_SCAN, otherUserId, orderedOtherIds, pageOf, toConnectionPerson }
