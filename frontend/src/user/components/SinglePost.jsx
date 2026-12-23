import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { FiArrowLeft } from 'react-icons/fi'
import { Toaster, toast } from 'sonner'
import { likePostAPI, viewPostAPI } from '../../services/allAPI'
import { TRACKS } from '../constants/tracks'
import FeedPost from './feed/FeedPost'
import ReportPost from './feed/ReportPost'
import { readSessionUser } from './profile/profileUtils'
import './feed/feed.css'

// One post on its own page (a shared link, or opened from a notification), in the same card as the feed
function SinglePost() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const token = sessionStorage.getItem('token') || ''
  const user = useMemo(() => readSessionUser(), [])
  const [post, setPost] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | missing | error
  const [attempt, setAttempt] = useState(0)
  const [reporting, setReporting] = useState(null)
  const likePending = useRef(false)

  useEffect(() => {
    let live = true
    viewPostAPI(id, token ? { Authorization: `Bearer ${token}` } : {}).then((response) => {
      if (!live) return
      const code = response?.status || response?.response?.status
      if (code === 200 && response.data?._id) {
        setPost(response.data)
        setStatus('ready')
      } else if (code === 404 || code === 400) {
        setStatus('missing')
      } else {
        setStatus('error')
      }
    })
    return () => { live = false }
  }, [id, token, attempt])

  const language = user.selectedLanguage || 'javascript'
  const goBack = () => {
    // "default" means this page was the first one opened, so there is nothing to go back to
    if (location.key !== 'default') navigate(-1)
    else navigate(token ? `/user/${language}/feed` : '/')
  }

  const setLiked = (liked) => setPost((current) => {
    const others = (current.likes || []).filter((likeId) => likeId?.toString() !== user._id)
    return { ...current, likes: liked ? [...others, user._id] : others }
  })

  // The like changes at once and goes back if the server says no
  const handleLike = async (postId, wasLiked) => {
    if (!token) {
      toast.info('Log in to like posts')
      return
    }
    if (likePending.current) return
    likePending.current = true
    setLiked(!wasLiked)
    const response = await likePostAPI({ postId }, { Authorization: `Bearer ${token}` })
    likePending.current = false
    if (response?.status === 200) {
      setLiked(response.data.isLiked)
    } else {
      setLiked(wasLiked)
      toast.error('Could not update your like. Please try again.')
    }
  }

  const languageLabel = TRACKS[String(post?.language || '').toLowerCase()]?.label || post?.language || ''

  return (
    <main className="min-h-full w-full px-3.5 pt-6 pb-24 sm:px-6 sm:pt-8" style={{ background: 'var(--page)', color: 'var(--ink)' }}>
      <div className="mx-auto w-full max-w-[620px]">
        <header className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="grid size-10 place-items-center rounded-full hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/10"
          >
            <FiArrowLeft aria-hidden="true" size={20} />
          </button>
          <h1 className="text-xl font-bold">Post</h1>
        </header>

        {!token && (
          <p className="mb-4 rounded-xl border px-4 py-3 text-sm" style={{ borderColor: 'var(--line)', background: 'var(--card)', color: 'var(--mute)' }}>
            <Link to="/login" className="font-semibold underline" style={{ color: 'var(--ink)' }}>Log in</Link> to like and comment on this post.
          </p>
        )}

        {status === 'loading' && (
          <div className="fd-card fd-ghost" aria-label="Loading post"><i /><i /><i /></div>
        )}

        {status === 'missing' && (
          <div className="fd-end" role="alert">
            <h2>This post isn’t available</h2>
            <p>It may have been deleted, or the link is wrong.</p>
            <button type="button" className="fd-button" onClick={goBack}>Go back</button>
          </div>
        )}

        {status === 'error' && (
          <div className="fd-end" role="alert">
            <h2>The post didn’t load</h2>
            <p>Check your connection and try again.</p>
            <button type="button" className="fd-button" onClick={() => { setStatus('loading'); setAttempt((value) => value + 1) }}>Try again</button>
          </div>
        )}

        {status === 'ready' && post && (
          <FeedPost
            post={post}
            user={user}
            token={token}
            languageLabel={languageLabel}
            replyRequest={null}
            canComment={Boolean(token)}
            onLike={handleLike}
            onReport={token ? setReporting : () => toast.info('Log in to report posts')}
            onCommentCount={(postId, commentsCount) => setPost((current) => ({ ...current, commentsCount }))}
          />
        )}
      </div>

      {reporting && <ReportPost key={reporting._id} post={reporting} token={token} onClose={() => setReporting(null)} />}
      <Toaster position="bottom-center" richColors />
    </main>
  )
}

export default SinglePost
