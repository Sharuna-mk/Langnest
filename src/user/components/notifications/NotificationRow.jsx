import { useState } from 'react'
import { FiCheck, FiCircle, FiCornerUpLeft, FiHeart, FiMessageCircle, FiX } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import { avatar, avatarFallback, focusRing, iconButton } from './styles'

const icons = {
  comment: FiMessageCircle,
  reply: FiCornerUpLeft,
  like: FiHeart,
}

const targetFor = (notification) => {
  if (['comment', 'reply', 'like'].includes(notification.type) && notification.data?.postId) {
    return `/posts/${notification.data.postId}`
  }
  if (['connection_request', 'connection_accept'].includes(notification.type) && notification.sender?._id) {
    return `/user/profile/${notification.sender._id}`
  }
  return null
}

const badgeColors = {
  like: 'bg-[#d94363] text-white',
  connection_request: 'bg-[#6273c7] text-white',
  connection_accept: 'bg-[#6273c7] text-white',
}

const formatRelativeTime = (value) => {
  const date = new Date(value)
  const timestamp = date.getTime()
  if (!Number.isFinite(timestamp)) return ''
  const elapsed = Math.max(0, Date.now() - timestamp)
  const minutes = Math.floor(elapsed / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  if (hours < 48) return 'Yesterday'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

function NotificationRow({ notification, pending, onMarkRead, onDelete }) {
  const navigate = useNavigate()
  const [avatarFailed, setAvatarFailed] = useState(false)
  const Icon = icons[notification.type] || FiCircle
  const target = targetFor(notification)
  const senderName = notification.sender?.username || notification.title || 'LangNest'
  // Some saved messages start with the sender's name, which the row already shows
  const text = notification.message || ''
  const message = text.startsWith(`${senderName} `) ? text.slice(senderName.length + 1) : text
  const date = new Date(notification.createdAt)
  const exactTime = Number.isFinite(date.getTime()) ? date.toLocaleString() : ''

  const openTarget = async () => {
    if (!target || pending) return
    if (!notification.isRead) await onMarkRead(notification._id)
    navigate(target)
  }

  const onRowKeyDown = (event) => {
    if (!target || event.target.closest('button') || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    openTarget()
  }

  return (
    <article
      className={`flex min-w-0 items-center gap-2.5 border-b border-(--line) px-3 py-3.5 text-(--ink) transition-colors last:border-b-0 sm:gap-3.5 sm:px-4.5 sm:py-4 ${focusRing} ${notification.isRead ? '' : 'bg-(--soft)'} ${target ? 'cursor-pointer hover:bg-[color-mix(in_srgb,var(--soft)_72%,var(--card))]' : ''}`}
      onClick={target ? openTarget : undefined}
      onKeyDown={target ? onRowKeyDown : undefined}
      role={target ? 'link' : undefined}
      tabIndex={target ? 0 : undefined}
      aria-label={target ? `Open notification from ${senderName}` : undefined}
    >
      <div className="relative size-11 shrink-0">
        {notification.sender?.profile && !avatarFailed
          ? <img className={avatar} src={notification.sender.profile} alt="" onError={() => setAvatarFailed(true)} />
          : <span className={avatarFallback} aria-hidden="true">{senderName.slice(0, 1).toUpperCase()}</span>}
        <span className={`absolute -right-0.5 -bottom-0.5 flex size-5.5 items-center justify-center rounded-full border-2 ${notification.isRead ? 'border-(--card)' : 'border-(--soft)'} ${badgeColors[notification.type] || 'bg-(--action) text-(--on-action)'}`} aria-hidden="true">
          <Icon size={13} strokeWidth={2.2} />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[13px] leading-snug wrap-anywhere sm:text-sm ${notification.isRead ? '' : 'font-medium'}`}>
          <strong className="font-bold">{senderName}</strong>{message ? <> {message}</> : null}
          {!notification.isRead && <span className="sr-only"> Unread</span>}
        </p>
        <time className="mt-1 inline-block text-xs text-(--mute)" dateTime={notification.createdAt} title={exactTime}>
          {formatRelativeTime(notification.createdAt)}
        </time>
      </div>
      <div className="flex shrink-0 items-center sm:gap-0.5">
        {!notification.isRead && (
          <button
            type="button"
            className={`${iconButton} hover:enabled:text-(--ink)`}
            aria-label={`Mark notification from ${senderName} as read`}
            aria-disabled={pending}
            disabled={pending}
            onClick={(event) => {
              event.stopPropagation()
              onMarkRead(notification._id)
            }}
          >
            <FiCheck size={18} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          className={`${iconButton} hover:enabled:text-(--danger)`}
          aria-label={`Delete notification from ${senderName}`}
          aria-disabled={pending}
          disabled={pending}
          onClick={(event) => {
            event.stopPropagation()
            onDelete(notification._id)
          }}
        >
          <FiX size={18} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export default NotificationRow
