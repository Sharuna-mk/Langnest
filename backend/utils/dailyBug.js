// Date, puzzle and streak rules for the Daily bug. These are plain functions with no database
// access, so they can be tested on their own.
const { PUZZLES } = require('../data/dailyBugs')

const DEFAULT_TIME_ZONE = 'Asia/Kolkata'
const DEFAULT_LANGUAGE = 'javascript'
const DAY_MS = 24 * 60 * 60 * 1000

// MERN learners get the JavaScript, React and Node.js puzzles, taking turns
const MERN = PUZZLES.javascript.flatMap((_, index) =>
  [PUZZLES['node.js'][index], PUZZLES.react[index], PUZZLES.javascript[index]].filter(Boolean)
)
const LISTS = { ...PUZZLES, mern: MERN }
const BY_ID = new Map(Object.values(PUZZLES).flat().map((puzzle) => [puzzle.id, puzzle]))
// Which track each puzzle's code is written in, for MERN puzzles
const TRACK_OF = new Map(Object.entries(PUZZLES).flatMap(([language, list]) => list.map((puzzle) => [puzzle.id, language])))

// An invalid time zone in the environment falls back to the default instead of breaking every request
function resolveTimeZone(timeZone) {
  if (!timeZone) return DEFAULT_TIME_ZONE
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone })
    return timeZone
  } catch {
    console.warn(`DAILY_BUG_TIMEZONE "${timeZone}" is not a valid time zone, using ${DEFAULT_TIME_ZONE}`)
    return DEFAULT_TIME_ZONE
  }
}

// Today's date in the given time zone, as YYYY-MM-DD
function todayIn(timeZone, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (type) => parts.find((part) => part.type === type).value
  return `${get('year')}-${get('month')}-${get('day')}`
}

const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

// Days since 1970-01-01 for a YYYY-MM-DD string. The string is read as a calendar date, not a moment.
function dayNumber(day) {
  const [year, month, date] = day.split('-').map(Number)
  return Math.round(Date.UTC(year, month - 1, date) / DAY_MS)
}

function fromDayNumber(number) {
  const date = new Date(number * DAY_MS)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

const previousDay = (day) => fromDayNumber(dayNumber(day) - 1)

// The last `count` days up to and including `day`, oldest first
const lastDays = (day, count = 7) =>
  Array.from({ length: count }, (_, index) => fromDayNumber(dayNumber(day) - (count - 1 - index)))

// User.selectedLanguage holds htmlcss, javascript, react, java, python, node.js or MERN
function normaliseLanguage(value) {
  const language = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return Object.hasOwn(LISTS, language) ? language : DEFAULT_LANGUAGE
}

// Everyone with the same language gets the same puzzle on the same day
function pickBug(language, day) {
  const list = LISTS[normaliseLanguage(language)]
  const index = ((dayNumber(day) % list.length) + list.length) % list.length
  return list[index]
}

const findBug = (id) => BY_ID.get(id) || null
const trackOf = (id) => TRACK_OF.get(id) || null

// The streak fields after solving on `day`. Solving twice on one day changes nothing.
function nextStreak(user, day) {
  const streak = user.bugStreak || 0
  const best = user.bugBestStreak || 0
  const solved = user.bugSolvedCount || 0
  if (user.bugLastSolvedDay === day) {
    return { bugStreak: streak, bugBestStreak: best, bugSolvedCount: solved, bugLastSolvedDay: day }
  }
  const next = user.bugLastSolvedDay === previousDay(day) ? streak + 1 : 1
  return { bugStreak: next, bugBestStreak: Math.max(best, next), bugSolvedCount: solved + 1, bugLastSolvedDay: day }
}

// The streak to show today: a streak whose last solve was before yesterday has ended
function currentStreak(user, today) {
  const last = user.bugLastSolvedDay
  return last === today || last === previousDay(today) ? user.bugStreak || 0 : 0
}

module.exports = {
  DEFAULT_TIME_ZONE,
  resolveTimeZone,
  todayIn,
  isDay,
  dayNumber,
  previousDay,
  lastDays,
  normaliseLanguage,
  pickBug,
  findBug,
  trackOf,
  nextStreak,
  currentStreak,
}
