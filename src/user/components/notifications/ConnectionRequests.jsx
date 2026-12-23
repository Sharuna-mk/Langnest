import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useNotification } from '../../../context/notificationHooks'
import { acceptConnectionAPI, declineConnectionAPI, getConnectionRequestsAPI } from '../../../services/allAPI'
import { useSessionCheck } from '../settings/useSettings'
import { avatar, avatarFallback, card, primaryButton, secondaryButton, textButton } from './styles'

const responseStatus = (response) => response?.status || response?.response?.status
const currentUserId = () => {
  try {
    return JSON.parse(sessionStorage.getItem('userDetails') || '{}')?._id || ''
  } catch {
    return ''
  }
}

function ConnectionRequests() {
  const userId = currentUserId()
  const token = sessionStorage.getItem('token') || ''
  const header = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])
  const sessionEnded = useSessionCheck()
  const { markConnectionRequestReadLocally, fetchNotifications } = useNotification()
  const [state, setState] = useState({ key: userId, requests: [], status: 'loading', error: '' })
  const [busyState, setBusyState] = useState({ key: userId, ids: [] })
  const current = useMemo(
    () => state.key === userId ? state : { key: userId, requests: [], status: 'loading', error: '' },
    [state, userId]
  )
  const busyIds = useMemo(
    () => busyState.key === userId ? busyState.ids : [],
    [busyState, userId]
  )

  const applyRequestsResponse = useCallback((response) => {
    if (sessionEnded(response)) return
    if (responseStatus(response) !== 200) {
      setState((previous) => ({
        key: userId,
        requests: previous.key === userId ? previous.requests : [],
        status: 'error',
        error: response?.response?.data?.message || 'Could not load connection requests.',
      }))
      return
    }
    setState({
      key: userId,
      requests: Array.isArray(response.data?.requests) ? response.data.requests : [],
      status: 'ready',
      error: '',
    })
  }, [sessionEnded, userId])

  const loadRequests = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setState((previous) => ({
        key: userId,
        requests: previous.key === userId ? previous.requests : [],
        status: 'loading',
        error: '',
      }))
    }
    try {
      applyRequestsResponse(await getConnectionRequestsAPI(header))
    } catch (error) {
      setState({ key: userId, requests: [], status: 'error', error: error?.message || 'Could not load connection requests.' })
    }
  }, [applyRequestsResponse, header, userId])

  useEffect(() => {
    let active = true
    getConnectionRequestsAPI(header)
      .then((response) => {
        if (active) applyRequestsResponse(response)
      })
      .catch((error) => {
        if (active) setState({ key: userId, requests: [], status: 'error', error: error?.message || 'Could not load connection requests.' })
      })
    return () => { active = false }
  }, [applyRequestsResponse, header, userId])

  const updateRequest = useCallback(async (request, action) => {
    const requestId = String(request._id)
    if (busyIds.includes(requestId)) return
    const previous = current.requests
    setBusyState((stateNow) => ({
      key: userId,
      ids: [...(stateNow.key === userId ? stateNow.ids : []), requestId],
    }))
    setState((stateNow) => ({
      key: userId,
      requests: (stateNow.key === userId ? stateNow.requests : []).filter((item) => String(item._id) !== requestId),
      status: 'ready',
      error: '',
    }))

    const response = action === 'accept'
      ? await acceptConnectionAPI(request.user._id, header)
      : await declineConnectionAPI(request.user._id, header)
    setBusyState((stateNow) => ({
      key: userId,
      ids: (stateNow.key === userId ? stateNow.ids : []).filter((id) => id !== requestId),
    }))
    if (sessionEnded(response)) {
      setState((stateNow) => ({ ...stateNow, requests: previous }))
      return
    }
    if (responseStatus(response) !== 200) {
      setState((stateNow) => ({ ...stateNow, requests: previous }))
      toast.error(response?.response?.data?.message || `Could not ${action} this request.`)
      return
    }
    markConnectionRequestReadLocally(request._id)
    await fetchNotifications()
    toast.success(action === 'accept' ? 'Connection accepted' : 'Request declined')
  }, [busyIds, current.requests, fetchNotifications, header, markConnectionRequestReadLocally, sessionEnded, userId])

  if (current.status === 'loading' && !current.requests.length) return null
  if (current.status === 'error') {
    return (
      <section className={`${card} mb-4.5`} aria-labelledby="nt-requests-title">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5">
          <h2 id="nt-requests-title" className="text-[17px] font-bold text-(--ink)">Connection requests</h2>
        </div>
        <div className="grid justify-items-center gap-2 px-5 py-8 text-center text-sm text-(--mute)" role="alert">
          <p>{current.error}</p>
          <button type="button" className={textButton} onClick={() => loadRequests(true)}>Retry</button>
        </div>
      </section>
    )
  }
  if (current.status === 'ready' && !current.requests.length) return null

  return (
    <section className={`${card} mb-4.5`} aria-labelledby="nt-requests-title">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5">
        <h2 id="nt-requests-title" className="text-[17px] font-bold text-(--ink)">Connection requests</h2>
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-(--soft) px-1.5 text-xs font-bold text-(--mute)">{current.requests.length}</span>
      </div>
      <div className="px-3 pb-2">
        {current.requests.map((request) => {
          const user = request.user || {}
          const busy = busyIds.includes(String(request._id))
          return (
            <article className="flex min-w-0 flex-wrap items-center gap-3 border-t border-(--line) px-2 py-3 sm:flex-nowrap" key={request._id}>
              {user.profile
                ? <img className={avatar} src={user.profile} alt="" />
                : <span className={avatarFallback} aria-hidden="true">{(user.username || '?').slice(0, 1).toUpperCase()}</span>}
              <div className="grid min-w-0 flex-1 gap-0.5">
                <strong className="truncate text-sm text-(--ink)">{user.username || 'LangNest member'}</strong>
                <span className="text-xs text-(--mute)">
                  {request.mutualCount} mutual {request.mutualCount === 1 ? 'connection' : 'connections'}
                </span>
              </div>
              <div className="flex w-full shrink-0 items-center justify-end gap-1 sm:w-auto">
                <button
                  type="button"
                  className={primaryButton}
                  aria-disabled={busy}
                  disabled={busy}
                  onClick={() => updateRequest(request, 'accept')}
                >
                  Accept
                </button>
                <button
                  type="button"
                  className={secondaryButton}
                  aria-disabled={busy}
                  disabled={busy}
                  onClick={() => updateRequest(request, 'decline')}
                >
                  Decline
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default ConnectionRequests
