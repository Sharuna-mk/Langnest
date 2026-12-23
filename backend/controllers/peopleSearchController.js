const User = require('../models/userModel')
const { MIN_QUERY, escapeRegex, normalizeQuery, toPerson, rankPeople } = require('../utils/peopleSearch')

// The database returns this many matches; ranking then keeps the best 20
const CANDIDATES = 200

// GET /api/people-search?q=<text>&sameLanguage=<true|false>
exports.searchPeople = async (req, res) => {
  const { q, sameLanguage } = req.query

  // ?q=a&q=b arrives as a list; anything but a plain value is a bad request
  if (Array.isArray(q) || (q !== undefined && typeof q !== 'string')) {
    return res.status(400).json({ message: 'The search must be text' })
  }
  if (sameLanguage !== undefined && sameLanguage !== 'true' && sameLanguage !== 'false') {
    return res.status(400).json({ message: 'sameLanguage must be true or false' })
  }

  const query = normalizeQuery(q)
  if (query.length < MIN_QUERY) return res.status(200).json({ people: [] })

  try {
    const me = await User.findById(req.payload.id).select('selectedLanguage').lean()
    if (!me) return res.status(404).json({ message: 'User not found' })
    const myLanguage = (me.selectedLanguage || '').toLowerCase()

    const filter = {
      _id: { $ne: req.payload.id },
      username: { $regex: escapeRegex(query), $options: 'i' },
      // an account with no role counts as a normal user
      $or: [{ role: 'user' }, { role: null }, { role: { $exists: false } }]
    }
    if (sameLanguage === 'true') {
      // no language chosen means nobody can match
      if (!myLanguage) return res.status(200).json({ people: [] })
      filter.selectedLanguage = { $regex: `^${escapeRegex(myLanguage)}$`, $options: 'i' }
    }

    const found = await User.find(filter)
      .select('username profile bio selectedLanguage isPremium')
      .sort({ username: 1 })
      .limit(CANDIDATES)
      .lean()

    return res.status(200).json({ people: rankPeople(found.map(toPerson), query, myLanguage) })
  } catch {
    return res.status(500).json({ message: 'Could not search people' })
  }
}
