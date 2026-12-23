import React, { useEffect, useRef, useState } from 'react'
import { IoIosMore } from 'react-icons/io'
import { AiOutlineLike, AiFillLike } from 'react-icons/ai'
import { BiCommentDetail } from 'react-icons/bi'
import { FaRegShareSquare } from 'react-icons/fa'
import { BsBookmark, BsBookmarkFill } from 'react-icons/bs'
import { formatDistanceToNow } from 'date-fns'
import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'
import Avatar from './Avatar'
import { TrackChip, LevelChip, TagChip } from './Chip'
import LearningReactions from './LearningReactions'
import premiumbadge from '../../../assets/premiumuser.png'

const CLAMP = 280 // chars before "Show more"

// Responsive media grid: 1 → full, 2 → halves, 3+ → 2-col with "+N" overlay.
function MediaGrid({ images = [] }) {
  if (!images.length) return null
  const shown = images.slice(0, 4)
  const extra = images.length - shown.length
  const cols = shown.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
  return (
    <div className={`mt-3 grid ${cols} gap-1.5 rounded-xl overflow-hidden`}>
      {shown.map((url, i) => (
        <div key={i} className={`relative ${shown.length === 3 && i === 0 ? 'row-span-2' : ''}`}>
          <Zoom>
            <img
              src={url}
              alt=""
              className="w-full h-full max-h-[28rem] object-cover bg-gray-100 dark:bg-gray-800"
            />
          </Zoom>
          {extra > 0 && i === shown.length - 1 && (
            <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-2xl font-bold pointer-events-none">
              +{extra}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// The single post card used across Feed, Profile and SinglePost.
// `menuItems`: [{ label, onClick, danger }] populate the "…" dropdown so each
// surface controls its own actions (Report vs Edit/Delete) without forking the card.
function PostCard({
  post,
  currentUserId,
  isLikedExtra = false,
  onLike,
  onShare,
  menuItems = [],
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [reaction, setReaction] = useState(null) // local-only (no backend yet)
  const [saved, setSaved] = useState(false)       // local-only (no backend yet)
  const menuRef = useRef(null)

  useEffect(() => {
    const onDoc = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const liked = isLikedExtra || (Array.isArray(post.likes) && post.likes.some((l) => l?.toString() === currentUserId))
  const likeCount = Array.isArray(post.likes) ? post.likes.length : 0
  const author = post.userid || {}
  const body = post.text || ''
  const long = body.length > CLAMP
  const shownText = expanded || !long ? body : `${body.slice(0, CLAMP)}…`

  const timeAgo = post.createdAt
    ? formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })
    : ''

  return (
    <article className="ln-card ln-fade-up w-full max-w-2xl mb-6 bg-white dark:bg-surface-dark text-black dark:text-white overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between px-4 sm:px-5 pt-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={author.profile} size="md" ring />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-semibold truncate">{author.username || 'Unknown'}</p>
              {author.isPremium && <img src={premiumbadge} className="w-4 h-4" alt="premium" />}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              {timeAgo && <span>{timeAgo}</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <TrackChip value={post.language} />
          {menuItems.length > 0 && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
                aria-label="More options"
              >
                <IoIosMore />
              </button>
              {menuOpen && (
                <div className="absolute right-0 z-20 mt-1 w-48 rounded-xl bg-white dark:bg-gray-800 shadow-[var(--shadow-pop)] border border-border dark:border-border-dark py-1 ln-fade-up">
                  {menuItems.map((mi, i) => (
                    <button
                      key={i}
                      onClick={() => { setMenuOpen(false); mi.onClick?.() }}
                      className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${mi.danger ? 'text-red-500' : 'text-gray-700 dark:text-gray-200'}`}
                    >
                      {mi.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-4 sm:px-5 mt-3">
        {post.title && <h2 className="text-lg font-bold leading-snug">{post.title}</h2>}
        {body && (
          <p className="mt-1.5 text-[15px] leading-relaxed text-gray-700 dark:text-gray-200 whitespace-pre-line break-words">
            {shownText}
            {long && (
              <button
                onClick={() => setExpanded((e) => !e)}
                className="ml-1 text-accent font-medium hover:underline"
              >
                {expanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </p>
        )}

        {/* level + tags (rendered only when present in data) */}
        {(post.level || (post.tags && post.tags.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <LevelChip value={post.level} />
            {(post.tags || []).map((t, i) => <TagChip key={i} tag={t} />)}
          </div>
        )}
      </div>

      {/* Media */}
      <div className="px-4 sm:px-5">
        <MediaGrid images={post.imageUrl || []} />
      </div>

      {/* Action bar */}
      <div className="mt-4 px-4 sm:px-5 py-2.5 border-t border-border dark:border-border-dark flex items-center justify-between">
        <button
          type="button"
          onClick={() => onLike?.(post._id)}
          className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${liked ? 'text-accent' : 'text-gray-500 dark:text-gray-400 hover:text-accent'}`}
        >
          {liked ? <AiFillLike className="text-xl" /> : <AiOutlineLike className="text-xl" />}
          <span>{likeCount > 0 ? likeCount : 'Like'}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((s) => !s)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-accent transition-colors"
        >
          <BiCommentDetail className="text-xl" />
          <span>Comment</span>
        </button>

        <LearningReactions mine={reaction} onReact={setReaction} />

        <button
          type="button"
          onClick={() => setSaved((s) => !s)}
          className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${saved ? 'text-accent' : 'text-gray-500 dark:text-gray-400 hover:text-accent'}`}
        >
          {saved ? <BsBookmarkFill className="text-lg" /> : <BsBookmark className="text-lg" />}
        </button>

        <button
          type="button"
          onClick={() => onShare?.(post)}
          className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-accent transition-colors"
        >
          <FaRegShareSquare className="text-lg" />
        </button>
      </div>

      {/* Inline comments (UI only — no comment endpoint yet) */}
      {showComments && <CommentBox author={author} />}
    </article>
  )
}

// Local-only comment composer. TODO: wire to a comments endpoint when available.
function CommentBox() {
  const [comments, setComments] = useState([])
  const [draft, setDraft] = useState('')
  const add = () => {
    const t = draft.trim()
    if (!t) return
    setComments((c) => [...c, t]) // optimistic, local-only
    setDraft('')
  }
  return (
    <div className="px-4 sm:px-5 pb-4 border-t border-border dark:border-border-dark">
      <div className="flex gap-2 mt-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add a comment or code review…"
          className="flex-1 rounded-full px-4 py-2 text-sm bg-gray-100 dark:bg-gray-800 border border-transparent focus:border-accent focus:outline-none"
        />
        <button onClick={add} className="px-4 py-2 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90">
          Post
        </button>
      </div>
      <div className="mt-3 space-y-2">
        {comments.map((c, i) => (
          <p key={i} className="text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-800/60 rounded-lg px-3 py-2">{c}</p>
        ))}
      </div>
    </div>
  )
}

export default PostCard
