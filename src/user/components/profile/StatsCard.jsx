import React from 'react'
import { FiEye } from 'react-icons/fi'
import { StreakWeek } from '../dailyBug/Streak'
import { formatNumber } from './profileUtils'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-300'
const bar = 'rounded-lg bg-gray-200 motion-safe:animate-pulse dark:bg-gray-800'

function Tile({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3 min-[480px]:block dark:border-gray-700">
      <dt className="text-sm font-medium text-gray-600 min-[480px]:order-2 min-[480px]:mt-1 dark:text-gray-400">{label}</dt>
      <dd className="text-3xl font-extrabold leading-none tabular-nums min-[480px]:order-1">{formatNumber(value)}</dd>
    </div>
  )
}

/**
 * "Your learning stats": the daily bug streak and the last seven days.
 * streak: the object useDailyBug returns ({ status, data, retry }).
 */
function StatsCard({ streak }) {
  // 'off' means signed out or no account: there is nothing to show
  if (streak.status === 'off') return null
  const stats = streak.data?.streak

  return (
    <section
      aria-labelledby="profile-stats-title"
      className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-sm sm:p-6 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="profile-stats-title" className="text-xl font-semibold">Your learning stats</h2>
        <span className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
          <FiEye aria-hidden="true" className="size-4" />
          Private to you
        </span>
      </div>

      {streak.status === 'loading' && (
        <div aria-hidden="true" className="mt-4 space-y-3">
          <div className="grid gap-3 min-[480px]:grid-cols-3">
            <div className={`h-14 min-[480px]:h-20 ${bar}`} />
            <div className={`h-14 min-[480px]:h-20 ${bar}`} />
            <div className={`h-14 min-[480px]:h-20 ${bar}`} />
          </div>
          <div className={`h-12 ${bar}`} />
        </div>
      )}

      {streak.status === 'error' && (
        <p role="alert" className="mt-4 text-sm text-gray-600 dark:text-gray-400">
          Could not load your stats.{' '}
          <button
            type="button"
            onClick={streak.retry}
            className={`min-h-11 font-semibold text-blue-700 underline underline-offset-2 dark:text-sky-300 ${focus}`}
          >
            Try again
          </button>
        </p>
      )}

      {streak.status === 'ready' && stats && (
        <>
          <dl className="mt-4 grid gap-3 min-[480px]:grid-cols-3">
            <Tile label="Day streak" value={stats.current} />
            <Tile label="Best streak" value={stats.best} />
            <Tile label="Bugs found" value={stats.solved} />
          </dl>
          <div className="mt-5 max-w-md">
            <StreakWeek week={stats.week} />
          </div>
        </>
      )}
    </section>
  )
}

export default StatsCard
