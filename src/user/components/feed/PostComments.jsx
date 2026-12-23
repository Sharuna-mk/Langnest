import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiMaximize2, FiMessageCircle } from 'react-icons/fi'
import { formatDistanceShort } from '../../../utils/timeUtils'
import UserPhoto from './UserPhoto'

// Threads shown when the comments open, and how many more each "See more" adds
const FIRST_THREADS = 2
const MORE_THREADS = 10

const nameOf = (comment) => comment.userId?.username || 'Learner'

// Replies are normal comments that start with "@name", so they are placed under
// the latest earlier comment from that person
const arrange = (comments) => {
  const entries = []
  comments.forEach((comment) => {
    const target = entries
      .filter(({ name }) => comment.text === `@${name}` || comment.text.startsWith(`@${name} `))
      .reduce((best, entry) => (best && best.name.length > entry.name.length ? best : entry), null)
    const entry = { comment, name: nameOf(comment), mention: target ? `@${target.name}` : '', replies: [] }
    entry.parent = target ? target.parent || target : null
    entry.parent?.replies.push(entry)
    entries.push(entry)
  })
  // Newest conversation first, right under the comment box
  return entries.filter((entry) => !entry.parent).reverse()
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

// A photo and a rounded field; the Post button appears once something is typed
function CommentBox({ user, inputRef, start = '', label, placeholder, autoFocus, onSend, onCancel }) {
  const [draft, setDraft] = useState(start)
  const [sending, setSending] = useState(false)
  const ownRef = useRef(null)
  const ref = inputRef || ownRef

  useEffect(() => {
    if (!autoFocus || !ref.current) return
    ref.current.focus()
    ref.current.setSelectionRange(start.length, start.length)
  }, [autoFocus, ref, start])

  const submit = async (event) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    setSending(true)
    const sent = await onSend(text)
    setSending(false)
    if (sent) setDraft('')
  }

  return (
    <form className="fd-box" onSubmit={submit}>
      <UserPhoto user={user} small />
      <div className="fd-field">
        <input
          ref={ref}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape' && onCancel) onCancel() }}
          maxLength={2000}
          aria-label={label}
          placeholder={placeholder}
        />
        {draft.trim() && <button type="submit" disabled={sending}>{sending ? 'Posting' : 'Post'}</button>}
      </div>
    </form>
  )
}

function Comment({ entry, authorId, onReply, children }) {
  const { comment, name, mention } = entry
  const isAuthor = Boolean(authorId) && comment.userId?._id === authorId
  return (
    <li>
      <UserPhoto user={comment.userId} small />
      <div>
        <header>
          {comment.userId?._id
            ? <Link to={`/user/profile/${comment.userId._id}`}><b>{name}</b></Link>
            : <b>{name}</b>}
          {isAuthor && <span className="fd-tag">Author</span>}
          {comment.createdAt && <time dateTime={comment.createdAt}>{formatDistanceShort(comment.createdAt)}</time>}
        </header>
        <p>{mention && <strong>{mention}</strong>}{mention ? comment.text.slice(mention.length).replace(/^\s+/, ' ') : comment.text}</p>
        <button type="button" className="fd-reply" aria-label={`Reply to ${name}`} onClick={() => onReply(name)}>
          <FiMessageCircle aria-hidden="true" />
          <span>Reply</span>
        </button>
        {children}
      </div>
    </li>
  )
}

// Shown only after the reader opens the comments
function PostComments({ comments, count, user, authorId, loading, loadFailed, onRetry, error, inputRef, onSend }) {
  const [shown, setShown] = useState(FIRST_THREADS)
  const [replying, setReplying] = useState(null)
  const threads = arrange(comments)
  const visible = threads.slice(0, shown)
  const hidden = threads.slice(shown).reduce((sum, entry) => sum + 1 + entry.replies.length, 0)

  const sendReply = async (text) => {
    const sent = await onSend(text)
    if (sent) setReplying(null)
    return sent
  }

  return (
    <section className="fd-talk" aria-label="Comments">
      <CommentBox
        user={user}
        inputRef={inputRef}
        label="Write a comment"
        placeholder={count ? 'Add a comment…' : 'Be the first to comment…'}
        onSend={onSend}
      />

      {error && <p className="fd-error" role="alert">{error}</p>}
      {loading && <p className="fd-wait" role="status">Loading comments…</p>}
      {loadFailed && (
        <p className="fd-error" role="alert">
          Could not load the comments. <button type="button" className="fd-retry" onClick={onRetry}>Try again</button>
        </p>
      )}

      {visible.length > 0 && (
        <ul className="fd-list">
          {visible.map((entry) => {
            const id = entry.comment._id
            const reply = (name) => setReplying({ id, name })
            return (
              <Comment key={id} entry={entry} authorId={authorId} onReply={reply}>
                {entry.replies.length > 0 && (
                  <ul>
                    {entry.replies.map((item) => (
                      <Comment key={item.comment._id} entry={item} authorId={authorId} onReply={reply} />
                    ))}
                  </ul>
                )}
                {replying?.id === id && (
                  <CommentBox
                    key={replying.name}
                    user={user}
                    start={`@${replying.name} `}
                    label={`Reply to ${replying.name}`}
                    placeholder="Add a reply…"
                    autoFocus
                    onSend={sendReply}
                    onCancel={() => setReplying(null)}
                  />
                )}
              </Comment>
            )
          })}
        </ul>
      )}

      {hidden > 0 && (
        <button type="button" className="fd-more" onClick={() => setShown(shown + MORE_THREADS)}>
          <span aria-hidden="true"><FiMaximize2 /></span>
          See {plural(hidden, 'more comment')}
        </button>
      )}
    </section>
  )
}

export default PostComments
