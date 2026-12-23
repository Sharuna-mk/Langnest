import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { getDailyBugAPI, guessDailyBugAPI, revealDailyBugAPI } from '../../../services/allAPI'

const FALLBACK = 'Something went wrong with today’s bug. Please try again.'

// commonAPI returns axios errors instead of throwing them
const statusOf = (response) => response?.status ?? response?.response?.status
const messageOf = (response) => response?.response?.data?.message || FALLBACK

/**
 * Loads today's Daily bug and sends guesses. The server picks the puzzle from the user's
 * selected language and does all the checking.
 *
 * status is 'off' (signed out), 'loading', 'ready' or 'error'.
 * guess(line) and reveal() resolve to the new state, or null when nothing changed.
 */
export default function useDailyBug(token) {
  const [reload, setReload] = useState(0)
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  // key ties a result to the token and load it came from, so a new token shows "loading" without an extra render
  const key = `${token}:${reload}`
  const [result, setResult] = useState({ key: null, status: 'loading', data: null })

  const header = useCallback(() => ({ Authorization: `Bearer ${token}` }), [token])

  useEffect(() => {
    if (!token) return
    let active = true
    getDailyBugAPI(header()).then((response) => {
      if (!active) return
      if (statusOf(response) === 200 && response.data?.puzzle) setResult({ key, status: 'ready', data: response.data })
      // A signed-out or removed account just doesn't see the card
      else if ([401, 404].includes(statusOf(response))) setResult({ key, status: 'off', data: null })
      else setResult({ key, status: 'error', data: null })
    })
    return () => { active = false }
  }, [token, key, header])

  // Fetch again without showing "loading", for example when the tab comes back after midnight
  const refresh = useCallback(async () => {
    if (!token || busy.current) return
    const response = await getDailyBugAPI(header())
    if (statusOf(response) === 200 && response.data?.puzzle && !busy.current) {
      setResult({ key, status: 'ready', data: response.data })
    }
  }, [token, key, header])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  const send = useCallback(async (request) => {
    if (busy.current) return null
    busy.current = true
    setPending(true)
    const response = await request()
    busy.current = false
    setPending(false)

    if (statusOf(response) === 200 && response.data?.puzzle) {
      setResult({ key, status: 'ready', data: response.data })
      return response.data
    }
    toast.error(messageOf(response))
    // The server's state moved on (finished elsewhere, or a new day), so show what it has now
    if ([400, 409].includes(statusOf(response))) refresh()
    return null
  }, [key, refresh])

  const puzzleId = result.data?.puzzle.id
  const guess = useCallback(
    (line) => send(() => guessDailyBugAPI({ line, puzzleId }, header())),
    [send, puzzleId, header]
  )
  const reveal = useCallback(
    () => send(() => revealDailyBugAPI({ puzzleId }, header())),
    [send, puzzleId, header]
  )
  const retry = useCallback(() => setReload((count) => count + 1), [])

  const current = result.key === key ? result : { status: 'loading', data: null }
  return {
    status: token ? current.status : 'off',
    data: token ? current.data : null,
    pending,
    guess,
    reveal,
    retry,
  }
}
