import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useSocketActions } from '../../../context/socketHooks'
import { updateNotificationPrefsAPI } from '../../../services/allAPI'
import { replyOf } from './settingsData'

// Signs the user out on this device and leaves the page
export const useSignOut = () => {
  const navigate = useNavigate()
  const socketActions = useSocketActions()
  return useCallback((to = '/') => {
    socketActions?.disconnectSocket?.()
    sessionStorage.clear()
    navigate(to, { replace: true })
  }, [navigate, socketActions])
}

// Returns check(response): true (after signing out) when the session has ended
export const useSessionCheck = () => {
  const signOut = useSignOut()
  return useCallback((response) => {
    if (replyOf(response).status !== 401) return false
    signOut('/login')
    // Each page mounts its own Toaster, so show this once the sign-in page is up
    window.setTimeout(() => toast.error('Please sign in again', { id: 'session-ended' }), 150)
    return true
  }, [signOut])
}

export const useAuthHeader = (token) => useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

// Notification switches: the change shows at once (onSaved) and is undone if the server refuses it
export const useNotificationPrefs = (token, onSaved) => {
  const [pending, setPending] = useState({})
  const busy = useRef(new Set())
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()

  const toggle = useCallback(async (key, value) => {
    if (busy.current.has(key)) return
    busy.current.add(key)
    setPending((current) => ({ ...current, [key]: true }))
    onSaved({ [key]: value })
    const response = await updateNotificationPrefsAPI({ [key]: value }, header)
    busy.current.delete(key)
    setPending((current) => ({ ...current, [key]: false }))
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status !== 200) {
      onSaved({ [key]: !value })
      toast.error(reply.message || 'Could not save that. Try again.')
    }
  }, [header, onSaved, sessionEnded])

  return { pending, toggle }
}

// Loads data once per token and on retry. `request` must be stable (a module function).
// status: 'loading' | 'ready' | 'error'
export const useLoad = (request, token, pick = (data) => data) => {
  const [state, setState] = useState({ key: null, status: 'loading', data: null, message: '' })
  const [attempt, setAttempt] = useState(0)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const key = `${token}:${attempt}`

  useEffect(() => {
    let live = true
    request(header).then((response) => {
      if (!live || sessionEnded(response)) return
      const reply = replyOf(response)
      setState(reply.status === 200
        ? { key, status: 'ready', data: pick(reply.data), message: '' }
        : { key, status: 'error', data: null, message: reply.message || 'Could not load this. Check your connection.' })
    })
    return () => { live = false }
    // pick is read once per load on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, header, key, sessionEnded])

  // A new key means the last result is stale until the new one arrives
  const current = state.key === key ? state : { key, status: 'loading', data: null, message: '' }
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const setData = useCallback((update) => {
    setState((previous) => ({ ...previous, data: typeof update === 'function' ? update(previous.data) : update }))
  }, [])
  return { ...current, retry, setData }
}
