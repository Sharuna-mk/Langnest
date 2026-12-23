// Pure helpers for the people search (no database needed, so they can be tested alone)

const MIN_QUERY = 2
const MAX_QUERY = 50
const MAX_RESULTS = 20

// Puts a backslash before every character that has a meaning inside a regular expression
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Trimmed and cut to the longest allowed search
const normalizeQuery = (value) => String(value ?? '').trim().slice(0, MAX_QUERY)

// A missing bio sometimes arrives as the text "undefined" or "null"
const cleanBio = (bio) => {
  const text = String(bio ?? '').trim()
  return text === 'undefined' || text === 'null' ? '' : text
}

const lower = (value) => String(value || '').toLowerCase()

// Only these fields ever leave the server
const toPerson = (user) => ({
  _id: user._id,
  username: user.username,
  profile: user.profile || '',
  bio: cleanBio(user.bio),
  selectedLanguage: user.selectedLanguage || '',
  isPremium: Boolean(user.isPremium)
})

/**
 * Orders people for the results list:
 * 1. people on the searcher's language first,
 * 2. usernames that start with the search before usernames that only contain it,
 * 3. alphabetical.
 * Returns at most MAX_RESULTS people.
 */
const rankPeople = (people, query, myLanguage) => {
  const search = lower(query)
  const mine = lower(myLanguage)
  const score = (person) => [
    mine && lower(person.selectedLanguage) === mine ? 0 : 1,
    lower(person.username).startsWith(search) ? 0 : 1
  ]

  return [...people]
    .sort((a, b) => {
      const left = score(a)
      const right = score(b)
      return left[0] - right[0] || left[1] - right[1] || lower(a.username).localeCompare(lower(b.username))
    })
    .slice(0, MAX_RESULTS)
}

module.exports = { MIN_QUERY, MAX_QUERY, MAX_RESULTS, escapeRegex, normalizeQuery, cleanBio, toPerson, rankPeople }
