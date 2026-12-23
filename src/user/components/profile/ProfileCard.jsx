import React from 'react'
import { FiShare2 } from 'react-icons/fi'
import ProBadge from '../ui/ProBadge'
import { formatNumber, initialOf } from './profileUtils'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-300'

// "4 posts": the number is bold, the word follows it
function Stat({ value, singular, plural = `${singular}s`, onClick }) {
  const content = (
    <>
      <strong className="font-bold tabular-nums">{formatNumber(value)}</strong> {value === 1 ? singular : plural}
    </>
  )
  if (!onClick) return <span className="whitespace-nowrap">{content}</span>
  return (
    <button type="button" onClick={onClick} className={`whitespace-nowrap rounded hover:underline ${focus}`}>
      {content}
    </button>
  )
}

/**
 * The identity header: photo on the left, details on the right.
 * counts: { status: 'loading' | 'ready' | 'error', connections, posts, likes, joined, onRetry }
 */
function ProfileCard({ username, bio, photo, onPhotoError, isPremium, language, counts, onEdit, onShare }) {
  return (
    <article className="relative rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-sm sm:p-6 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100">
      <div className="flex min-w-0 items-start gap-4 sm:items-center sm:gap-8">
        {photo ? (
          <img
            src={photo}
            alt={`${username}'s profile photo`}
            width="150"
            height="150"
            onError={onPhotoError}
            className="size-20 flex-none rounded-full bg-gray-200 object-cover sm:size-32 lg:size-37.5 dark:bg-gray-800"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-20 flex-none place-items-center rounded-full bg-gray-200 text-3xl font-bold text-gray-800 sm:size-32 sm:text-5xl lg:size-37.5 dark:bg-gray-700 dark:text-gray-100"
          >
            {initialOf(username)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 id="profile-name" className="min-w-0 break-words text-2xl font-bold leading-tight sm:text-3xl">
              {username}
            </h1>
            {isPremium ? (
              <ProBadge size="lg" />
            ) : (
              <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                Free plan
              </span>
            )}
          </div>

          <div className="mt-3 min-h-6 text-base" aria-live="polite">
            {counts.status === 'loading' && (
              <span aria-hidden="true" className="inline-block h-5 w-56 max-w-full rounded bg-gray-200 motion-safe:animate-pulse dark:bg-gray-800" />
            )}
            {counts.status === 'ready' && (
              <p className="flex flex-wrap gap-x-5 gap-y-1">
                <Stat value={counts.posts} singular="post" />
                <Stat value={counts.connections} singular="connection" onClick={counts.connections > 0 ? counts.onOpenConnections : undefined} />
                <Stat value={counts.likes} singular="like" />
              </p>
            )}
            {counts.status === 'error' && (
              <p role="alert" className="text-sm text-gray-600 dark:text-gray-400">
                Could not load your numbers.{' '}
                <button
                  type="button"
                  onClick={counts.onRetry}
                  className={`min-h-11 font-semibold text-blue-700 underline underline-offset-2 dark:text-sky-300 ${focus}`}
                >
                  Try again
                </button>
              </p>
            )}
          </div>

          {language && <p className="mt-3 break-words font-bold">{language}</p>}

          {bio ? (
            <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-gray-600 dark:text-gray-400">{bio}</p>
          ) : (
            <button
              type="button"
              onClick={onEdit}
              className={`mt-1 min-h-11 text-left text-sm text-gray-600 underline underline-offset-2 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 ${focus}`}
            >
              Add a bio to tell people what you are learning
            </button>
          )}

          {counts.joined && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Joined {counts.joined}</p>}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onEdit}
          className={`min-h-11 flex-1 rounded-full bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 sm:flex-none ${focus}`}
        >
          Edit profile
        </button>
        <button
          type="button"
          onClick={onShare}
          className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-blue-700 px-6 text-sm font-semibold text-blue-700 hover:bg-blue-50 sm:flex-none dark:border-sky-300 dark:text-sky-300 dark:hover:bg-sky-950 ${focus}`}
        >
          <FiShare2 aria-hidden="true" className="size-4" />
          Share profile
        </button>
      </div>
    </article>
  )
}

export default ProfileCard
