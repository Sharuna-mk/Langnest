const User = require('../models/userModel')
const DailyBugAttempt = require('../models/dailyBugAttemptModel')
const {
  resolveTimeZone,
  todayIn,
  lastDays,
  normaliseLanguage,
  pickBug,
  findBug,
  trackOf,
  nextStreak,
  currentStreak,
} = require('../utils/dailyBug')

const TIME_ZONE = resolveTimeZone(process.env.DAILY_BUG_TIMEZONE)
const USER_FIELDS = 'selectedLanguage bugStreak bugBestStreak bugSolvedCount bugLastSolvedDay'
const WRONG_GUESSES_BEFORE_REVEAL = 2
const NEW_BUG = 'A new bug is ready. Take a look!'

// Thrown for answers that aren't server errors, such as a bad line number
class DailyBugError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const loadUser = async (userId) => {
  const user = await User.findById(userId).select(USER_FIELDS).lean()
  if (!user) throw new DailyBugError(404, 'User not found')
  return user
}

// Today's puzzle for this user. Once they have guessed, it is the puzzle saved with that guess.
const puzzleFor = (user, day, attempt) => {
  if (attempt) {
    const saved = findBug(attempt.bugId)
    if (saved) return { language: attempt.language, puzzle: saved }
  }
  const language = normaliseLanguage(user.selectedLanguage)
  return { language, puzzle: pickBug(language, day) }
}

// What the browser may see. The bug line, answer and hints stay on the server until they are earned.
const buildState = async (userId, user, day, attempt) => {
  const { language, puzzle } = puzzleFor(user, day, attempt)
  const wrongLines = attempt?.wrongLines || []
  const result = attempt?.result || null

  const week = lastDays(day)
  const solvedDays = await DailyBugAttempt.find({ user: userId, day: { $in: week }, result: 'found' }).select('day').lean()
  const solved = new Set(solvedDays.map((row) => row.day))

  return {
    day,
    language,
    puzzle: {
      id: puzzle.id,
      language: trackOf(puzzle.id),
      file: puzzle.file,
      lines: puzzle.code.split('\n'),
    },
    attempt: {
      wrongLines,
      result,
      ...(wrongLines.length > 0 && { hint: puzzle.hint }),
      ...(result && { bugLine: puzzle.bug, answer: puzzle.answer }),
    },
    streak: {
      current: currentStreak(user, day),
      best: user.bugBestStreak || 0,
      solved: user.bugSolvedCount || 0,
      week: week.map((date) => ({ day: date, solved: solved.has(date) })),
    },
  }
}

const sendError = (res, error, action) => {
  if (error instanceof DailyBugError) return res.status(error.status).json({ message: error.message })
  console.error(`Daily bug ${action} failed:`, error)
  return res.status(500).json({ message: 'Something went wrong with today’s bug. Please try again.' })
}

// Adds the solve to the user's streak exactly once. The filter only matches the streak that was read,
// so two requests at the same moment can't both add to it.
const recordSolve = async (userId, day) => {
  for (let tries = 0; tries < 3; tries++) {
    const user = await loadUser(userId)
    if (user.bugLastSolvedDay === day) return
    const { modifiedCount } = await User.updateOne(
      { _id: userId, bugLastSolvedDay: user.bugLastSolvedDay ?? null },
      { $set: nextStreak(user, day) }
    )
    if (modifiedCount === 1) return
  }
  throw new Error('Could not save the daily bug streak')
}

// GET /api/daily-bug
exports.getDailyBug = async (req, res) => {
  try {
    const userId = req.payload.id
    const day = todayIn(TIME_ZONE)
    const [user, attempt] = await Promise.all([
      loadUser(userId),
      DailyBugAttempt.findOne({ user: userId, day }).lean(),
    ])
    return res.status(200).json(await buildState(userId, user, day, attempt))
  } catch (error) {
    return sendError(res, error, 'load')
  }
}

// Checks one guess and saves it. Returns the attempt as saved and whether the guess was right.
const applyGuess = async (userId, user, day, line, puzzleId, canRetry) => {
  const existing = await DailyBugAttempt.findOne({ user: userId, day }).lean()
  const { language, puzzle } = puzzleFor(user, day, existing)
  const lines = puzzle.code.split('\n')

  // A page left open past midnight still shows yesterday's puzzle
  if (puzzleId !== undefined && puzzleId !== puzzle.id) throw new DailyBugError(409, NEW_BUG)

  if (!Number.isInteger(line) || line < 1 || line > lines.length || !lines[line - 1].trim()) {
    throw new DailyBugError(400, 'Pick one of the lines of code.')
  }
  if (existing?.result) throw new DailyBugError(409, 'You’ve already finished today’s bug.')
  if (existing?.wrongLines.includes(line)) throw new DailyBugError(400, 'You’ve already tried that line.')

  const found = line === puzzle.bug
  // The filters only match an unfinished attempt, so a double click can't count twice.
  // If none matches, the upsert tries to create today's attempt and the unique index refuses a second one.
  const filter = found
    ? { user: userId, day, result: null }
    : { user: userId, day, result: null, wrongLines: { $ne: line } }
  const update = found
    ? { $setOnInsert: { language, bugId: puzzle.id }, $set: { result: 'found', finishedAt: new Date() } }
    : { $setOnInsert: { language, bugId: puzzle.id }, $addToSet: { wrongLines: line } }

  try {
    const attempt = await DailyBugAttempt.findOneAndUpdate(filter, update, { upsert: true, returnDocument: 'after' }).lean()
    return { attempt, found }
  } catch (error) {
    if (error?.code !== 11000) throw error
    // Another request changed today's attempt first. Check this guess again against what it saved.
    if (canRetry) return applyGuess(userId, user, day, line, puzzleId, false)
    throw new DailyBugError(409, 'Today’s bug changed while you were guessing. Please try again.')
  }
}

// POST /api/daily-bug/guess  { line, puzzleId? }
exports.guessDailyBug = async (req, res) => {
  try {
    const userId = req.payload.id
    const day = todayIn(TIME_ZONE)
    const user = await loadUser(userId)
    const { attempt, found } = await applyGuess(userId, user, day, req.body?.line, req.body?.puzzleId, true)

    if (found) await recordSolve(userId, day)
    const fresh = found ? await loadUser(userId) : user
    return res.status(200).json(await buildState(userId, fresh, day, attempt))
  } catch (error) {
    return sendError(res, error, 'guess')
  }
}

// POST /api/daily-bug/reveal  { puzzleId? }
exports.revealDailyBug = async (req, res) => {
  try {
    const userId = req.payload.id
    const day = todayIn(TIME_ZONE)
    const user = await loadUser(userId)
    const puzzleId = req.body?.puzzleId
    if (puzzleId !== undefined) {
      const existing = await DailyBugAttempt.findOne({ user: userId, day }).lean()
      if (puzzleFor(user, day, existing).puzzle.id !== puzzleId) throw new DailyBugError(409, NEW_BUG)
    }
    const attempt = await DailyBugAttempt.findOneAndUpdate(
      { user: userId, day, result: null, [`wrongLines.${WRONG_GUESSES_BEFORE_REVEAL - 1}`]: { $exists: true } },
      { $set: { result: 'shown', finishedAt: new Date() } },
      { returnDocument: 'after' }
    ).lean()

    if (!attempt) {
      const latest = await DailyBugAttempt.findOne({ user: userId, day }).lean()
      if (latest?.result) throw new DailyBugError(409, 'You’ve already finished today’s bug.')
      throw new DailyBugError(400, `Try ${WRONG_GUESSES_BEFORE_REVEAL} lines before asking for the answer.`)
    }
    return res.status(200).json(await buildState(userId, user, day, attempt))
  } catch (error) {
    return sendError(res, error, 'reveal')
  }
}
