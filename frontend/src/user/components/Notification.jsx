import { FiCheck } from 'react-icons/fi'
import { Toaster } from 'sonner'
import ConnectionRequests from './notifications/ConnectionRequests'
import NotificationRow from './notifications/NotificationRow'
import { useNotificationsFeed } from './notifications/useNotificationsFeed'
import { card, primaryButton, secondaryButton, skeleton, textButton } from './notifications/styles'

function SkeletonRows({ count, label }) {
  return (
    <div className="py-0.5" aria-label={label}>
      {Array.from({ length: count }, (_, item) => (
        <div className="flex items-center gap-3.5 border-b border-(--line) px-4.5 py-4" key={item}>
          <span className={`${skeleton} size-11 shrink-0 rounded-full`} />
          <span className="grid flex-1 gap-2">
            <i className={`${skeleton} h-2.5 w-3/4 max-w-80 rounded-full`} />
            <i className={`${skeleton} h-2.5 w-1/4 max-w-24 rounded-full`} />
          </span>
        </div>
      ))}
    </div>
  )
}

function Notification() {
  const {
    notifications,
    unreadCount,
    hasMore,
    feedStatus,
    pendingIds,
    markingAll,
    markOneRead,
    deleteOne,
    markAllRead,
    loadMore,
    retry,
  } = useNotificationsFeed()

  const handleRead = async (id) => markOneRead(id)

  const handleDelete = async (id) => {
    await deleteOne(id)
  }

  // Pending requests already show, with Accept and Decline, in the Connection requests card above
  const visibleNotifications = notifications.filter((notification) => notification.type !== 'connection_request')

  const loadingFirstPage = feedStatus === 'idle' || feedStatus === 'loading'

  return (
    <main className="min-h-full w-full bg-(--page) px-3.5 pt-6 pb-24 text-(--ink) sm:px-6 sm:pt-8">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:gap-5">
          <div>
            <h1 className="text-[clamp(26px,4vw,32px)] leading-tight font-bold tracking-tight">Notifications</h1>
            <p className="mt-1.5 text-[13px] text-(--mute) sm:text-sm">Stay up to date with activity in your community.</p>
          </div>
          <button
            type="button"
            className={`${primaryButton} ml-auto shrink-0`}
            aria-disabled={unreadCount === 0 || markingAll}
            disabled={unreadCount === 0 || markingAll}
            onClick={markAllRead}
          >
            <FiCheck size={17} aria-hidden="true" />
            {markingAll ? 'Marking…' : 'Mark all read'}
          </button>
        </header>

        <ConnectionRequests />

        <section className={`${card} min-h-32`} aria-label="Notifications list" aria-busy={loadingFirstPage}>
          {loadingFirstPage && visibleNotifications.length === 0 && <SkeletonRows count={4} label="Loading notifications" />}

          {feedStatus === 'error' && (
            <div className="grid justify-items-center gap-2 px-5 py-8 text-center text-(--mute)" role="alert">
              <h2 className="text-base font-bold text-(--ink)">Couldn’t load notifications</h2>
              <p className="text-sm">Check your connection and try again.</p>
              <button type="button" className={secondaryButton} onClick={retry}>Retry</button>
            </div>
          )}

          {!loadingFirstPage && feedStatus !== 'error' && visibleNotifications.length === 0 && (
            <div className="grid min-h-45 lg:min-h-72 content-center justify-items-center gap-2 px-5 py-8 text-center text-(--mute)">
              <h2 className="text-base font-bold text-(--ink)">No notifications yet.</h2>
              <p className="text-sm">Activity on your posts will appear here.</p>
            </div>
          )}

          {visibleNotifications.length > 0 && (
            <div className="flex flex-col">
              {visibleNotifications.map((notification) => (
                <NotificationRow
                  key={notification._id}
                  notification={notification}
                  pending={pendingIds.includes(String(notification._id))}
                  onMarkRead={handleRead}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}

          {feedStatus === 'loading-more' && <SkeletonRows count={2} label="Loading more notifications" />}

          {feedStatus === 'load-error' && (
            <div className="flex items-center justify-center gap-2 p-3 text-[13px] text-(--mute)" role="alert">
              <span>Couldn’t load more notifications.</span>
              <button type="button" className={textButton} onClick={loadMore}>Retry</button>
            </div>
          )}
          {hasMore && feedStatus !== 'error' && (
            <div className="flex justify-center p-4">
              <button
                type="button"
                className={`${secondaryButton} min-w-35`}
                aria-disabled={feedStatus === 'loading-more'}
                disabled={feedStatus === 'loading-more'}
                onClick={loadMore}
              >
                {feedStatus === 'loading-more' ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </section>
      </div>
      <Toaster position="bottom-center" richColors />
    </main>
  )
}

export default Notification
