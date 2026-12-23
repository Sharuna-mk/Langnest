import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useNotification } from '../../../context/notificationHooks'
import { useSessionCheck } from '../settings/useSettings'

const responseStatus = (response) => response?.status || response?.response?.status
const responseMessage = (response, fallback) =>
  response?.response?.data?.message || response?.data?.message || fallback

const currentUserId = () => {
  try {
    return JSON.parse(sessionStorage.getItem('userDetails') || '{}')?._id || ''
  } catch {
    return ''
  }
}

export const useNotificationsFeed = () => {
  const userId = currentUserId()
  const {
    notifications,
    unreadCount,
    hasMore,
    nextCursor,
    feedStatus,
    feedError,
    fetchNotifications,
    markAsRead,
    markNotificationAsRead,
    deleteNotification,
  } = useNotification()
  const sessionEnded = useSessionCheck()
  const [pendingState, setPendingState] = useState({ key: userId, ids: [], all: false })
  const pending = pendingState.key === userId ? pendingState : { key: userId, ids: [], all: false }
  const setPendingId = useCallback((id, isPending) => {
    setPendingState((previous) => {
      const ids = previous.key === userId ? previous.ids : []
      return {
        key: userId,
        ids: isPending
          ? [...new Set([...ids, String(id)])]
          : ids.filter((item) => item !== String(id)),
        all: previous.key === userId ? previous.all : false,
      }
    })
  }, [userId])

  useEffect(() => {
    if (feedError) sessionEnded(feedError)
  }, [feedError, sessionEnded])

  const handleFailure = useCallback((response, fallback) => {
    if (sessionEnded(response)) return true
    if (responseStatus(response) !== 200) {
      toast.error(responseMessage(response, fallback))
      return true
    }
    return false
  }, [sessionEnded])

  const markOneRead = useCallback(async (id) => {
    setPendingId(id, true)
    const response = await markNotificationAsRead(id)
    setPendingId(id, false)
    return !handleFailure(response, 'Could not mark this notification as read.')
  }, [handleFailure, markNotificationAsRead, setPendingId])

  const deleteOne = useCallback(async (id) => {
    setPendingId(id, true)
    const response = await deleteNotification(id)
    setPendingId(id, false)
    if (handleFailure(response, 'Could not delete this notification.')) return false
    toast.success('Notification deleted')
    return true
  }, [deleteNotification, handleFailure, setPendingId])

  const markAllRead = useCallback(async () => {
    setPendingState((previous) => ({ key: userId, ids: previous.key === userId ? previous.ids : [], all: true }))
    const response = await markAsRead()
    setPendingState((previous) => ({ ...previous, all: false }))
    if (handleFailure(response, 'Could not mark notifications as read.')) return false
    toast.success('All notifications marked as read')
    return true
  }, [handleFailure, markAsRead, userId])

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || feedStatus === 'loading-more') return false
    const response = await fetchNotifications({ cursor: nextCursor })
    return !handleFailure(response, 'Could not load more notifications.')
  }, [fetchNotifications, feedStatus, handleFailure, hasMore, nextCursor])

  const retry = useCallback(async () => {
    const response = await fetchNotifications()
    return !handleFailure(response, 'Could not load notifications.')
  }, [fetchNotifications, handleFailure])

  return {
    notifications,
    unreadCount,
    hasMore,
    feedStatus,
    pendingIds: pending.ids,
    markingAll: pending.all,
    markOneRead,
    deleteOne,
    markAllRead,
    loadMore,
    retry,
  }
}
