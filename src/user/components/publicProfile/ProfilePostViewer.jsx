import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiArrowLeft } from 'react-icons/fi'
import { toast } from 'sonner'
import { likePostAPI } from '../../../services/allAPI'
import { TRACKS } from '../../constants/tracks'
import FeedPost from '../feed/FeedPost'
import ReportPost from '../feed/ReportPost'
import { readSessionUser } from '../profile/profileUtils'
import '../feed/feed.css'

/**
 * Full posts of one profile in a scrollable list, opened on the post that was clicked
 * (like Instagram and LinkedIn). It stays on the profile page: closing it returns to the grid.
 *
 * @param {object[]} props.posts       Posts loaded so far, newest first (same shape as a feed post)
 * @param {string}   props.startId     Post to scroll to when it opens
 * @param {string}   props.username    Whose posts these are
 * @param {boolean}  props.hasMore     More posts can be loaded
 * @param {boolean}  props.loadingMore A page is loading now
 * @param {Function} props.onLoadMore
 * @param {Function} props.onChange    (postId, patch) updates a post in the profile's list
 * @param {Function} props.onClose
 */
function ProfilePostViewer({ posts, startId, username, hasMore, loadingMore, onLoadMore, onChange, onClose }) {
  const token = sessionStorage.getItem('token') || ''
  const user = useMemo(() => readSessionUser(), [])
  const [reporting, setReporting] = useState(null)
  const likePending = useRef(new Set())
  const scroller = useRef(null)
  const sentinel = useRef(null)
  const loadRef = useRef(onLoadMore)

  useEffect(() => { loadRef.current = onLoadMore }, [onLoadMore])

  // Lock page scroll, close on Escape, give focus back to the tile that opened it
  useEffect(() => {
    const opener = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    scroller.current?.focus({ preventScroll: true })
    const onKey = (event) => { if (event.key === 'Escape' && !reporting) onClose() }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus?.({ preventScroll: true })
    }
  }, [onClose, reporting])

  // Start on the post that was clicked
  useEffect(() => {
    document.getElementById(`pv-${startId}`)?.scrollIntoView({ block: 'start' })
  }, [startId])

  // Keep loading older posts as the reader nears the end
  useEffect(() => {
    if (!hasMore || !sentinel.current) return undefined
    const watcher = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadRef.current()
    }, { root: scroller.current, rootMargin: '600px' })
    watcher.observe(sentinel.current)
    return () => watcher.disconnect()
  }, [hasMore, posts.length])

  const setLiked = (postId, liked) => {
    const post = posts.find((item) => item._id === postId)
    const others = (post?.likes || []).filter((id) => id?.toString() !== user._id)
    onChange(postId, { likes: liked ? [...others, user._id] : others })
  }

  // The like changes at once and goes back if the server says no
  const handleLike = async (postId, wasLiked) => {
    if (likePending.current.has(postId)) return
    likePending.current.add(postId)
    setLiked(postId, !wasLiked)
    const response = await likePostAPI({ postId }, { Authorization: `Bearer ${token}` })
    likePending.current.delete(postId)
    if (response?.status === 200) {
      setLiked(postId, response.data.isLiked)
    } else {
      setLiked(postId, wasLiked)
      toast.error('Could not update your like. Please try again.')
    }
  }

  return createPortal((
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${username}'s posts`}
      className="fixed inset-0 z-[60] flex flex-col"
      style={{ background: 'var(--page, #fff)', color: 'var(--ink, inherit)' }}
    >
      <header className="flex shrink-0 items-center gap-3 border-b px-3 py-2.5" style={{ borderColor: 'var(--line, #e5e7eb)' }}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to profile"
          className="grid size-10 place-items-center rounded-full hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/10"
        >
          <FiArrowLeft aria-hidden="true" size={20} />
        </button>
        <div className="min-w-0">
          <h2 className="text-base leading-tight font-bold">Posts</h2>
          <p className="truncate text-xs" style={{ color: 'var(--mute, #6b7280)' }}>{username}</p>
        </div>
      </header>

      <div ref={scroller} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
        <div className="mx-auto w-full max-w-[620px] px-2.5 pb-16 sm:px-0">
          {posts.map((post) => (
            <div key={post._id} id={`pv-${post._id}`} className="scroll-mt-2">
              <FeedPost
                post={post}
                user={user}
                token={token}
                languageLabel={TRACKS[String(post.language || '').toLowerCase()]?.label || post.language || ''}
                replyRequest={null}
                onLike={handleLike}
                onReport={setReporting}
                onCommentCount={(postId, commentsCount) => onChange(postId, { commentsCount })}
              />
            </div>
          ))}

          {hasMore && (
            <div ref={sentinel} className="flex justify-center py-6">
              <button type="button" onClick={onLoadMore} disabled={loadingMore} className="rounded-full border px-4 py-2 text-sm font-semibold disabled:opacity-60" style={{ borderColor: 'var(--line, #d1d5db)' }}>
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
          {!hasMore && posts.length > 0 && (
            <p className="py-8 text-center text-sm" style={{ color: 'var(--mute, #6b7280)' }}>That’s all of {username}’s posts.</p>
          )}
        </div>
      </div>

      {reporting && <ReportPost key={reporting._id} post={reporting} token={token} onClose={() => setReporting(null)} />}
    </div>
  ), document.body)
}

export default ProfilePostViewer
