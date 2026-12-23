import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNowStrict } from 'date-fns'
import { FaThumbsUp } from 'react-icons/fa'
import { FiCheck, FiCopy, FiMessageSquare, FiMoreHorizontal, FiShare, FiThumbsUp } from 'react-icons/fi'
import { toast } from 'sonner'
import { addPostCommentAPI, getPostCommentsAPI } from '../../../services/allAPI'
import ProBadge from '../ui/ProBadge'
import PostComments from './PostComments'
import PostImages from './PostImages'
import PostAttachments from './PostAttachments'
import { getPostAttachments } from '../../../utils/postFiles'
import UserPhoto from './UserPhoto'

// Text between ``` marks is shown as a code block
const CODE_BLOCK = /```[\w.+#-]*[ \t]*\r?\n?([\s\S]*?)```/

const isLong = (text) => text.length > 280 || text.split('\n').length > 8

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

const copyText = async (text) => {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const input = document.createElement('textarea')
  input.value = text
  input.style.position = 'fixed'
  input.style.opacity = '0'
  document.body.appendChild(input)
  input.select()
  const copied = document.execCommand('copy')
  input.remove()
  if (!copied) throw new Error('Clipboard unavailable')
}

function CodeBlock({ code }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await copyText(code)
      setCopied(true)
    } catch {
      toast.error('Could not copy the code')
    }
  }

  return (
    <div className="fd-code">
      <pre tabIndex={0}>{code}</pre>
      <button type="button" onClick={copy} aria-label={copied ? 'Code copied' : 'Copy code'}>
        {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
      </button>
    </div>
  )
}

function PostText({ text }) {
  const [open, setOpen] = useState(false)
  const long = isLong(text)

  return (
    <>
      <div className={`fd-text ${long && !open ? 'fd-clamp' : ''}`}>
        {/* split() puts the captured code in every second place */}
        {text.split(CODE_BLOCK).map((part, index) => (
          index % 2
            ? <CodeBlock key={index} code={part.trimEnd()} />
            : part.trim() && <p key={index}>{part.trim()}</p>
        ))}
      </div>
      {long && (
        <button type="button" className="fd-link" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  )
}

function PostMenu({ canReport, onCopyLink, onReport }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const choose = (action) => () => {
    setOpen(false)
    action()
  }

  return (
    <div className="fd-menu" ref={menuRef}>
      <button ref={buttonRef} type="button" aria-label="More options" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FiMoreHorizontal aria-hidden="true" />
      </button>
      {open && (
        <div>
          <button type="button" onClick={choose(onCopyLink)}>Copy link</button>
          {canReport && <button type="button" className="fd-danger" onClick={choose(onReport)}>Report</button>}
        </div>
      )}
    </div>
  )
}

// canComment is false for visitors who are not signed in: comments need an account to read or write
function FeedPost({ post, user, token, languageLabel, replyRequest, onLike, onReport, onCommentCount, canComment = true }) {
  const [comments, setComments] = useState(null)
  const [open, setOpen] = useState(false)
  const [closedRequest, setClosedRequest] = useState(null)
  const [error, setError] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [popped, setPopped] = useState(false)
  const articleRef = useRef(null)
  const inputRef = useRef(null)

  const postId = post._id
  const author = post.userid || {}
  const likes = Array.isArray(post.likes) ? post.likes : []
  const isLiked = Boolean(user._id) && likes.some((id) => id?.toString() === user._id)
  const attachments = getPostAttachments(post)
  const images = attachments.filter((item) => item.type === 'image').map((item) => item.url)
  const commentCount = comments?.length || post.commentsCount || 0
  const talkOpen = open || (Boolean(replyRequest) && replyRequest !== closedRequest)

  // Comments stay hidden until the reader opens them, so they are only fetched then
  const hasComments = canComment && (post.commentsCount || 0) > 0
  const commentsLoaded = comments !== null
  const commentsLoading = talkOpen && hasComments && !commentsLoaded && !loadFailed
  useEffect(() => {
    if (!talkOpen || !hasComments || commentsLoaded || loadFailed) return
    let active = true
    getPostCommentsAPI(postId, { Authorization: `Bearer ${token}` }).then((response) => {
      if (!active) return
      if (Array.isArray(response?.data?.comments)) setComments(response.data.comments)
      else setLoadFailed(true)
    })
    return () => { active = false }
  }, [talkOpen, hasComments, commentsLoaded, loadFailed, postId, token])

  useEffect(() => {
    if (!replyRequest) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    articleRef.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
    inputRef.current?.focus({ preventScroll: true })
  }, [replyRequest])

  const openTalk = () => {
    setOpen(true)
    // The comment box is only on the page after the next paint
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const toggleTalk = () => {
    if (!talkOpen) return openTalk()
    setOpen(false)
    setClosedRequest(replyRequest)
  }

  // Resolves to true when the comment was saved
  const sendComment = async (text) => {
    setError('')
    const response = await addPostCommentAPI(postId, { text }, { Authorization: `Bearer ${token}` })
    if (response?.status !== 201) {
      setError(response?.response?.data?.message || 'Could not post your comment.')
      return false
    }
    setOpen(true)
    // A post that had no comments has nothing to fetch; otherwise the fetch brings this one too
    setComments((list) => (list || !hasComments ? [...(list || []), response.data.comment] : list))
    onCommentCount(postId, response.data.commentsCount)
    return true
  }

  const copyLink = async () => {
    try {
      await copyText(`${window.location.origin}/posts/${postId}`)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy the link')
    }
  }

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title || `Post by ${author.username || 'LangNest'}`,
          text: post.text,
          url: `${window.location.origin}/posts/${postId}`,
        })
        return
      } catch (problem) {
        if (problem.name === 'AbortError') return
      }
    }
    await copyLink()
  }

  const like = () => {
    setPopped(!isLiked)
    onLike(postId, isLiked)
  }

  return (
    <article className="fd-card fd-post" ref={articleRef} aria-labelledby={`post-${postId}`}>
      <header>
        <UserPhoto user={author} />
        <div>
          <p>
            {author._id
              ? <Link to={`/user/profile/${author._id}`}><b>{author.username || 'Unknown user'}</b></Link>
              : <b>{author.username || 'Unknown user'}</b>}
            {author.isPremium && <ProBadge />}
          </p>
          <small>
            {languageLabel}
            {post.createdAt && `, ${formatDistanceToNowStrict(new Date(post.createdAt), { addSuffix: true })}`}
          </small>
        </div>
        <PostMenu
          canReport={Boolean(author._id) && author._id !== user._id}
          onCopyLink={copyLink}
          onReport={() => onReport(post)}
        />
      </header>

      <div className="fd-body">
        <h2 id={`post-${postId}`}>{post.title}</h2>
        <PostText text={post.text || ''} />
      </div>

      {images.length > 0 && <PostImages images={images} title={post.title} />}
      <PostAttachments attachments={attachments} />

      {(likes.length > 0 || commentCount > 0) && (
        <div className="fd-counts">
          {likes.length > 0 && <span><FaThumbsUp aria-hidden="true" />{plural(likes.length, 'like')}</span>}
          {commentCount > 0 && <button type="button" onClick={openTalk}>{plural(commentCount, 'comment')}</button>}
        </div>
      )}

      <div className="fd-actions">
        <button type="button" className={`fd-like ${popped && isLiked ? 'fd-pop' : ''}`} aria-pressed={isLiked} onClick={like}>
          {isLiked ? <FaThumbsUp aria-hidden="true" /> : <FiThumbsUp aria-hidden="true" />}
          <span>Like</span>
        </button>
        <button type="button" aria-expanded={talkOpen} onClick={toggleTalk}>
          <FiMessageSquare aria-hidden="true" />
          <span>Comment</span>
        </button>
        <button type="button" onClick={share}>
          <FiShare aria-hidden="true" />
          <span>Share</span>
        </button>
      </div>

      {talkOpen && !canComment && (
        <p className="fd-signin">
          <Link to="/login">Log in</Link> to read and write comments.
        </p>
      )}

      {talkOpen && canComment && (
        <PostComments
          comments={comments || []}
          count={commentCount}
          user={user}
          authorId={author._id}
          loading={commentsLoading}
          loadFailed={loadFailed}
          onRetry={() => setLoadFailed(false)}
          error={error}
          inputRef={inputRef}
          onSend={sendComment}
        />
      )}
    </article>
  )
}

export default FeedPost
