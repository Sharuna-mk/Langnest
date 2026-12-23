import React, { useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiCheckCircle } from 'react-icons/fi'
import { Toaster, toast } from 'sonner'
import { getFeedAPI, likePostAPI } from '../../services/allAPI'
import { shareContext } from '../../context/SearchContextShare'
import { ThemeContextShare } from '../../context/ThemeContext'
import { TRACKS } from '../constants/tracks'
import Search from './Search'
import FeedPost from './feed/FeedPost'
import ReportPost from './feed/ReportPost'
import PeopleResults from './feed/PeopleResults'
import DailyBugCard from './dailyBug/DailyBugCard'
import { StreakCard } from './dailyBug/Streak'
import useDailyBug from './dailyBug/useDailyBug'
import './feed/feed.css'

// How many posts are added each time the reader nears the end
const BATCH = 4

const readUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem('userDetails')) || {}
  } catch {
    return {}
  }
}

// The server searches with a pattern, so characters like + or ( need a backslash
const toPattern = (text) => encodeURIComponent(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

function PostSkeleton() {
  return (
    <div className="fd-card fd-ghost" aria-hidden="true">
      <i /><i /><i />
    </div>
  )
}

function Home() {
  const { searchKey } = useContext(shareContext)
  const { theme } = useContext(ThemeContextShare)

  const [token] = useState(() => sessionStorage.getItem('token') || '')
  const [user] = useState(readUser)
  const [posts, setPosts] = useState([])
  const [status, setStatus] = useState('loading')
  const [shown, setShown] = useState(BATCH)
  const [attempt, setAttempt] = useState(0)
  const [reporting, setReporting] = useState(null)
  const [replyTo, setReplyTo] = useState(null)
  const likePending = useRef(new Set())
  const moreRef = useRef(null)
  const dailyBug = useDailyBug(token)
  const streak = dailyBug.status === 'ready' ? dailyBug.data.streak : null

  const language = user.selectedLanguage || 'javascript'
  const languageLabel = TRACKS[language.toLowerCase()]?.label || language
  const createLink = `/user/${language}/create-post`
  const search = (searchKey || '').trim()

  // Load the feed, waiting for a short pause while someone is typing a search
  useEffect(() => {
    if (!token) return
    let active = true
    const timer = setTimeout(async () => {
      const response = await getFeedAPI(toPattern(search), { Authorization: `Bearer ${token}` })
      if (!active) return
      if (Array.isArray(response?.data)) {
        setPosts(response.data)
        setShown(BATCH)
        setStatus('ready')
      } else {
        setStatus('error')
      }
    }, search ? 300 : 0)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [token, search, attempt])

  // Show the next posts shortly before the reader reaches the end of the list
  const hasMore = shown < posts.length
  useEffect(() => {
    if (!hasMore || !moreRef.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShown((count) => count + BATCH)
    }, { rootMargin: '500px' })
    observer.observe(moreRef.current)
    return () => observer.disconnect()
  }, [hasMore, shown])

  const updatePost = (postId, change) =>
    setPosts((list) => list.map((post) => (post._id === postId ? { ...post, ...change(post) } : post)))

  const setLiked = (postId, liked) => updatePost(postId, (post) => {
    const others = (post.likes || []).filter((id) => id?.toString() !== user._id)
    return { likes: liked ? [...others, user._id] : others }
  })

  // The heart changes at once and goes back if the server says no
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

  const retry = () => {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  const toTop = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className="fd">
        <div className="fd-layout">
          <div className="min-w-0">
            <h1 className="sr-only">{languageLabel} feed</h1>
            <div className="fd-top"><Search /></div>

            {!search && <DailyBugCard bug={dailyBug} />}

            <PeopleResults query={search} token={token} />

            {status === 'loading' && <><PostSkeleton /><PostSkeleton /></>}

            {status === 'error' && (
              <div className="fd-end" role="alert">
                <h2>The feed didn’t load</h2>
                <p>Check your connection and try again.</p>
                <button type="button" className="fd-button" onClick={retry}>Try again</button>
              </div>
            )}

            {status === 'ready' && posts.slice(0, shown).map((post) => (
              <FeedPost
                key={post._id}
                post={post}
                user={user}
                token={token}
                languageLabel={languageLabel}
                replyRequest={replyTo?.postId === post._id ? replyTo : null}
                onLike={handleLike}
                onReport={setReporting}
                onCommentCount={(postId, commentsCount) => updatePost(postId, () => ({ commentsCount }))}
              />
            ))}

            {status === 'ready' && hasMore && <div ref={moreRef}><PostSkeleton /></div>}

            {status === 'ready' && !hasMore && posts.length > 0 && (
              <div className="fd-end">
                <FiCheckCircle aria-hidden="true" />
                <h2>{search ? 'That’s every match' : 'You’re all caught up'}</h2>
                <p>{search ? `Nothing else matches “${search}”.` : `You’ve seen every ${languageLabel} post.`}</p>
                <button type="button" className="fd-button" onClick={toTop}>Back to top</button>
              </div>
            )}

            {status === 'ready' && posts.length === 0 && (
              <div className="fd-end">
                <h2>{search ? 'No posts found' : 'No posts yet'}</h2>
                <p>{search ? 'Try a different word from the title.' : `Be the first to share something about ${languageLabel}.`}</p>
                {!search && <Link to={createLink} className="fd-button">Create a post</Link>}
              </div>
            )}
          </div>

          {streak && (
            <aside className="fd-rail">
              <StreakCard streak={streak} />
            </aside>
          )}
        </div>
      </div>

      {reporting && (
        <ReportPost key={reporting._id} post={reporting} token={token} onClose={() => setReporting(null)} />
      )}
      <Toaster position="bottom-center" theme={theme} mobileOffset={{ bottom: 88 }} />
    </>
  )
}

export default Home
