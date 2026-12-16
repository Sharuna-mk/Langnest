import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiCompass, FiTrendingUp } from 'react-icons/fi'
import { getFeedAPI } from '../../services/allAPI'
import { useUser } from '../../context/UserContext'
import { TRACKS, getTrack } from '../constants/tracks'
import Avatar from '../components/ui/Avatar'
import { Chip, TagChip } from '../components/ui/Chip'
import { Skeleton } from '../components/ui/Skeleton'
import EmptyState from '../components/ui/EmptyState'

const TABS = ['Trending', 'Learners', 'Tracks', 'Challenges']

// Seed challenges — no backend endpoint yet. // TODO: backend
const CHALLENGES = [
  { title: '7-Day React Streak', desc: 'Post one React tip or snippet every day this week.', track: 'react', joined: 1240 },
  { title: 'Python One-Liners', desc: 'Share your cleanest Python one-liner.', track: 'python', joined: 860 },
  { title: 'CSS Layout Battle', desc: 'Recreate a layout using only Flexbox or Grid.', track: 'htmlcss', joined: 540 },
  { title: 'Debug It!', desc: 'Post a bug and let the community fix it.', track: 'javascript', joined: 2010 },
]

function Explore() {
  const { token, reqHeader } = useUser()
  const navigate = useNavigate()
  const [tab, setTab] = useState('Trending')
  const [posts, setPosts] = useState(null)

  useEffect(() => {
    if (!token) return
    getFeedAPI('', '', reqHeader)
      .then((r) => setPosts(Array.isArray(r.data) ? r.data : []))
      .catch(() => setPosts([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Trending = most-liked posts.
  const trending = useMemo(
    () => (posts ? [...posts].sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0)).slice(0, 12) : null),
    [posts]
  )

  // Popular learners = authors ranked by total likes received.
  const learners = useMemo(() => {
    if (!posts) return null
    const map = new Map()
    posts.forEach((p) => {
      const u = p.userid
      if (!u?._id) return
      const cur = map.get(u._id) || { user: u, likes: 0, posts: 0 }
      cur.likes += p.likes?.length || 0
      cur.posts += 1
      map.set(u._id, cur)
    })
    return [...map.values()].sort((a, b) => b.likes - a.likes).slice(0, 10)
  }, [posts])

  // Track communities with live post counts.
  const trackStats = useMemo(() => {
    const counts = {}
    ;(posts || []).forEach((p) => {
      const key = String(p.language || 'global').toLowerCase()
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.values(TRACKS)
      .filter((t) => t.value !== 'global')
      .map((t) => ({ ...t, count: counts[t.value.toLowerCase()] || 0 }))
      .sort((a, b) => b.count - a.count)
  }, [posts])

  const popularTags = ['hooks', 'async', 'flexbox', 'recursion', 'api', 'state', 'regex', 'bigO']

  return (
    <div className="w-full max-w-3xl pt-6 pb-10">
      <header className="px-4 mb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><FiCompass className="text-accent" /> Explore</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Discover trending posts, top learners and challenges.</p>
      </header>

      {/* Popular tags */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 mb-4">
        {popularTags.map((t) => <TagChip key={t} tag={t} />)}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-4 border-b border-border dark:border-border-dark mb-4 overflow-x-auto no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t ? 'border-accent text-accent' : 'border-transparent text-gray-500 hover:text-accent'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="px-4">
        {tab === 'Trending' && (
          posts === null ? <GridSkeleton /> :
          trending.length === 0 ? <EmptyState icon={<FiTrendingUp />} title="No trending posts yet" /> :
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {trending.map((p) => (
              <button
                key={p._id}
                onClick={() => navigate(`/posts/${p._id}`)}
                className="ln-card text-left bg-white dark:bg-surface-dark overflow-hidden group"
              >
                {p.imageUrl?.[0]
                  ? <img src={p.imageUrl[0]} alt="" className="w-full h-28 object-cover" />
                  : <div className="w-full h-28 flex items-center justify-center text-2xl" style={{ background: `${getTrack(p.language).color}22` }}>{getTrack(p.language).emoji}</div>}
                <div className="p-3">
                  <Chip {...{ label: getTrack(p.language).label, color: getTrack(p.language).color }} dot={false} className="mb-1" />
                  <p className="text-sm font-semibold line-clamp-2">{p.title}</p>
                  <p className="text-xs text-gray-500 mt-1">❤ {p.likes?.length || 0}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {tab === 'Learners' && (
          learners === null ? <GridSkeleton /> :
          <div className="space-y-2">
            {learners.map(({ user, likes, posts }, i) => (
              <div key={user._id} className="ln-card bg-white dark:bg-surface-dark flex items-center gap-3 p-3">
                <span className="w-6 text-center font-bold text-gray-400">{i + 1}</span>
                <Avatar src={user.profile} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{user.username}</p>
                  <p className="text-xs text-gray-500">{posts} posts · {likes} likes</p>
                </div>
                <button className="px-4 py-1.5 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90">
                  Follow
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'Tracks' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {trackStats.map((t) => (
              <button
                key={t.value}
                onClick={() => navigate(`/user/${t.value}/feed`)}
                className="ln-card bg-white dark:bg-surface-dark p-4 text-left"
                style={{ borderTop: `3px solid ${t.color}` }}
              >
                <div className="text-3xl">{t.emoji}</div>
                <p className="font-bold mt-2">{t.label}</p>
                <p className="text-xs text-gray-500">{t.count} posts</p>
              </button>
            ))}
          </div>
        )}

        {tab === 'Challenges' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {CHALLENGES.map((c) => (
              <div key={c.title} className="ln-card bg-white dark:bg-surface-dark p-4" style={{ borderLeft: `4px solid ${getTrack(c.track).color}` }}>
                <Chip label={getTrack(c.track).label} color={getTrack(c.track).color} dot={false} />
                <h3 className="font-bold mt-2">{c.title}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{c.desc}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-500">{c.joined.toLocaleString()} joined</span>
                  <button className="px-4 py-1.5 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90">Join</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
    </div>
  )
}

export default Explore
