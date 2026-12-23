import React from 'react'
import { FiCheck } from 'react-icons/fi'
import { days } from './format'
import './dailyBug.css'

// Days arrive as YYYY-MM-DD calendar dates, so read and name them in UTC to keep the same date
const LONG = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' })
const SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' })
const toDate = (day) => {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date))
}

// The last seven days, oldest first; the last one is today
export function StreakWeek({ week, compact = false }) {
  return (
    <ul className={`db-week ${compact ? 'db-compact' : ''}`}>
      {week.map((item, index) => {
        const today = index === week.length - 1
        const date = toDate(item.day)
        const state = item.solved ? 'solved' : today ? 'not solved yet' : 'missed'
        return (
          <li key={item.day} className={`${item.solved ? 'db-yes' : ''} ${today ? 'db-today' : ''}`}>
            <span aria-hidden="true">{item.solved && <FiCheck />}</span>
            {!compact && <small aria-hidden="true">{SHORT.format(date).slice(0, 2)}</small>}
            <span className="sr-only">{`${LONG.format(date)}${today ? ' (today)' : ''}: ${state}`}</span>
          </li>
        )
      })}
    </ul>
  )
}

// Side card on wide feeds
export function StreakCard({ streak }) {
  return (
    <section className="db-side" aria-labelledby="db-streak-title">
      <h2 id="db-streak-title">Your streak</h2>
      <p className="db-now">
        <b>{streak.current}</b>
        <span>{streak.current === 1 ? 'day in a row' : 'days in a row'}</span>
      </p>
      <StreakWeek week={streak.week} />
      <small>Best streak: {days(streak.best)}</small>
    </section>
  )
}

// Under the name on the profile
export function StreakSummary({ streak }) {
  return (
    <section className="db-summary" aria-label="Daily bug">
      <dl>
        <div><dt>Day streak</dt><dd>{streak.current}</dd></div>
        <div><dt>Best streak</dt><dd>{streak.best}</dd></div>
        <div><dt>Bugs found</dt><dd>{streak.solved}</dd></div>
      </dl>
      <StreakWeek week={streak.week} />
    </section>
  )
}
