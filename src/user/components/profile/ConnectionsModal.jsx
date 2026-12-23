import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiSearch, FiX } from 'react-icons/fi'
import { Link } from 'react-router-dom'
import { getConnectionsListAPI } from '../../../services/allAPI'
import { useSessionCheck } from '../settings/useSettings'
import { initialOf, readSessionUser } from './profileUtils'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-300'

function Avatar({ person }) {
  const [broken, setBroken] = useState(false)
  if (person.profile && !broken) {
    return <img src={person.profile} alt="" width="44" height="44" onError={() => setBroken(true)} className="size-11 flex-none rounded-full bg-gray-200 object-cover dark:bg-gray-800" />
  }
  return (
    <span aria-hidden="true" className="grid size-11 flex-none place-items-center rounded-full bg-gray-200 text-base font-bold text-gray-800 dark:bg-gray-700 dark:text-gray-100">
      {initialOf(person.username)}
    </span>
  )
}

function SkeletonRows() {
  return (
    <div aria-label="Loading connections" className="space-y-1 p-2">
      {[0, 1, 2, 3, 4].map((item) => (
        <div key={item} className="flex items-center gap-3 px-2 py-2">
          <span className="size-11 flex-none rounded-full bg-gray-200 motion-safe:animate-pulse dark:bg-gray-800" />
          <span className="h-3 w-40 rounded bg-gray-200 motion-safe:animate-pulse dark:bg-gray-800" />
        </div>
      ))}
    </div>
  )
}

/**
 * Instagram-style list of a user's connections with a search box.
 * @param {string}   props.userId    Whose connections to list
 * @param {Function} props.onClose
 */
function ConnectionsModal({ userId, onClose }) {
  const token = sessionStorage.getItem('token') || ''
  const header = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const myId = useMemo(() => readSessionUser()._id, [])
  const sessionEnded = useSessionCheck()

  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [people, setPeople] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const inputRef = useRef(null)
  const latest = useRef(0) // ignores answers that arrive after a newer search

  // Focus the search box, lock page scroll, and give focus back to the opener on close
  useEffect(() => {
    const opener = document.activeElement
    inputRef.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus?.()
    }
  }, [onClose])

  // Wait for a short pause in typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  // First page for the current search
  useEffect(() => {
    const request = ++latest.current
    let live = true
    getConnectionsListAPI(userId, search, 1, header).then((response) => {
      if (!live || request !== latest.current || sessionEnded(response)) return
      if (response?.status === 200) {
        setPeople(response.data.connections || [])
        setTotal(response.data.total || 0)
        setHasMore(Boolean(response.data.hasMore))
        setPage(1)
        setMoreError(false)
        setStatus('ready')
      } else {
        setStatus('error')
      }
    })
    return () => { live = false }
  }, [userId, search, header, attempt, sessionEnded])

  const startSearch = (value) => {
    setQuery(value)
    setStatus('loading')
  }

  const loadMore = useCallback(async () => {
    if (loadingMore) return
    const request = latest.current
    setLoadingMore(true)
    setMoreError(false)
    const response = await getConnectionsListAPI(userId, search, page + 1, header)
    setLoadingMore(false)
    if (request !== latest.current || sessionEnded(response)) return
    if (response?.status === 200) {
      setPeople((current) => {
        const known = new Set(current.map((person) => person._id))
        return [...current, ...(response.data.connections || []).filter((person) => !known.has(person._id))]
      })
      setHasMore(Boolean(response.data.hasMore))
      setPage(page + 1)
    } else {
      setMoreError(true)
    }
  }, [loadingMore, userId, search, page, header, sessionEnded])

  return createPortal((
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button type="button" aria-label="Close connections" onClick={onClose} className="absolute inset-0 cursor-default bg-black/60" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="connections-title"
        className="relative flex max-h-[min(34rem,85dvh)] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-900 shadow-2xl dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      >
        <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
          <h2 id="connections-title" className="mx-auto text-base font-bold">Connections</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`absolute right-2 top-2 grid size-9 place-items-center rounded-full text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 ${focusRing}`}>
            <FiX aria-hidden="true" />
          </button>
        </header>

        <div className="border-b border-gray-200 p-3 dark:border-gray-800">
          <label className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 dark:bg-gray-800">
            <FiSearch aria-hidden="true" className="flex-none text-gray-500" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              maxLength={50}
              onChange={(event) => startSearch(event.target.value)}
              placeholder="Search"
              aria-label="Search connections"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-500"
            />
          </label>
        </div>

        <div className="min-h-40 flex-1 overflow-y-auto" aria-live="polite">
          {status === 'loading' && <SkeletonRows />}

          {status === 'error' && (
            <div role="alert" className="grid justify-items-center gap-2 px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
              <p>Couldn’t load connections.</p>
              <button type="button" onClick={() => { setStatus('loading'); setAttempt((value) => value + 1) }} className={`rounded-lg px-3 py-2 font-semibold text-blue-700 underline underline-offset-2 dark:text-sky-300 ${focusRing}`}>
                Try again
              </button>
            </div>
          )}

          {status === 'ready' && people.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-gray-600 dark:text-gray-400">
              {search ? `No connections match “${search}”.` : 'No connections yet.'}
            </p>
          )}

          {status === 'ready' && people.length > 0 && (
            <>
              <ul className="p-2" aria-label={`${total} connections`}>
                {people.map((person) => (
                  <li key={person._id}>
                    <Link
                      to={String(person._id) === String(myId) ? '/user/profile' : `/user/profile/${person._id}`}
                      onClick={onClose}
                      className={`flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-gray-100 dark:hover:bg-gray-800 ${focusRing}`}
                    >
                      <Avatar person={person} />
                      <span className="min-w-0">
                        <b className="block truncate text-sm font-semibold">{person.username}</b>
                        {person.selectedLanguage && <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{person.selectedLanguage}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {moreError && <p role="alert" className="px-4 pb-2 text-center text-xs text-red-500">Couldn’t load more.</p>}
              {hasMore && (
                <div className="flex justify-center p-3">
                  <button type="button" onClick={loadMore} disabled={loadingMore} className={`rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:hover:bg-gray-800 ${focusRing}`}>
                    {loadingMore ? 'Loading…' : 'Show more'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  ), document.body)
}

export default ConnectionsModal
