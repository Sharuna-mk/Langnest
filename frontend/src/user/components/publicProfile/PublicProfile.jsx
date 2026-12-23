import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  acceptConnectionAPI,
  accessChatAPI,
  declineConnectionAPI,
  deleteConnectionAPI,
  getPublicPostsAPI,
  getPublicProfileAPI,
  sendConnectionAPI
} from '../../../services/allAPI'
import { shareContext } from '../../../context/SearchContextShare'
import ConnectionsModal from '../profile/ConnectionsModal'
import ProfilePostViewer from './ProfilePostViewer'
import './publicProfile.css'

const responseStatus = (response) => response?.status || response?.response?.status

function PublicProfileInner({ id }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { setUserChat } = useContext(shareContext)
  const [profileStatus, setProfileStatus] = useState('loading')
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [postsStatus, setPostsStatus] = useState('loading')
  const [posts, setPosts] = useState([])
  const [postsError, setPostsError] = useState('')
  const [nextCursor, setNextCursor] = useState(null)
  const [showConnections, setShowConnections] = useState(false)
  const [viewerStart, setViewerStart] = useState(null)
  const [relationship, setRelationship] = useState('none')
  const [saving, setSaving] = useState(false)
  const [messageBusy, setMessageBusy] = useState(false)
  const [profileAttempt, setProfileAttempt] = useState(0)
  const [postsAttempt, setPostsAttempt] = useState(0)
  const [profileImageBroken, setProfileImageBroken] = useState(false)
  const profileRequest = useRef(0)
  const postsRequest = useRef(0)
  const authFailureHandled = useRef(false)

  const token = sessionStorage.getItem('token') || ''
  const reqHeader = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const handleAuthFailure = useCallback(() => {
    if (authFailureHandled.current) return
    authFailureHandled.current = true
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('userDetails')
    navigate('/login', { state: { notice: 'Please sign in again' } })
  }, [navigate])

  useEffect(() => {
    const requestId = ++profileRequest.current
    let active = true
    const load = async () => {
      const response = await getPublicProfileAPI(id, reqHeader)
      if (!active || requestId !== profileRequest.current) return
      if (responseStatus(response) === 401) {
        handleAuthFailure()
        return
      }
      if (responseStatus(response) === 404) {
        setProfileStatus('not-found')
        setProfile(null)
        setProfileError('')
        return
      }
      if (responseStatus(response) !== 200) {
        setProfileStatus('error')
        setProfile(null)
        setProfileError(response?.response?.data?.message || 'Could not load this profile.')
        return
      }
      setProfile(response.data)
      setRelationship(response.data.relationship)
      setProfileStatus('ready')
    }
    load()
    return () => { active = false }
  }, [id, profileAttempt, reqHeader, handleAuthFailure])

  useEffect(() => {
    const requestId = ++postsRequest.current
    let active = true
    const load = async () => {
      const response = await getPublicPostsAPI(id, null, 12, reqHeader)
      if (!active || requestId !== postsRequest.current) return
      if (responseStatus(response) === 401) {
        handleAuthFailure()
        return
      }
      if (responseStatus(response) === 404) {
        setPostsStatus('not-found')
        setPosts([])
        return
      }
      if (responseStatus(response) !== 200) {
        setPostsStatus('error')
        setPosts([])
        setPostsError(response?.response?.data?.message || 'Could not load posts.')
        return
      }
      setPosts(Array.isArray(response.data.posts) ? response.data.posts : [])
      setNextCursor(response.data.nextCursor || null)
      setPostsStatus('ready')
    }
    load()
    return () => { active = false }
  }, [id, postsAttempt, reqHeader, handleAuthFailure])

  useEffect(() => {
    if (postsStatus !== 'ready') return
    let saved
    try { saved = JSON.parse(sessionStorage.getItem(`profileScroll:${id}`) || 'null') } catch { saved = null }
    if (!saved || saved.key !== location.key || !Number.isFinite(saved.position)) return
    requestAnimationFrame(() => window.scrollTo({ top: saved.position, behavior: 'auto' }))
  }, [id, location.key, postsStatus])

  const loadMore = async () => {
    if (!nextCursor || postsStatus === 'loading-more') return
    const requestId = ++postsRequest.current
    let active = true
    setPostsStatus('loading-more')
    const response = await getPublicPostsAPI(id, nextCursor, 12, reqHeader)
    if (!active || requestId !== postsRequest.current) return
    if (responseStatus(response) === 401) {
      handleAuthFailure()
      return
    }
    if (responseStatus(response) !== 200) {
      setPostsStatus('load-error')
      setPostsError(response?.response?.data?.message || 'Could not load more posts.')
      return
    }
    setPosts((current) => [...current, ...(Array.isArray(response.data.posts) ? response.data.posts : [])])
    setNextCursor(response.data.nextCursor || null)
    setPostsStatus('ready')
  }

  const changeRelationship = async (action, optimistic) => {
    if (saving) return
    const previous = relationship
    const optimisticCountDelta = Number(optimistic === 'connected') - Number(previous === 'connected')
    setRelationship(optimistic)
    if (optimisticCountDelta) {
      setProfile((current) => ({ ...current, connectionCount: Math.max(0, (current?.connectionCount || 0) + optimisticCountDelta) }))
    }
    setSaving(true)
    let response
    if (action === 'send') response = await sendConnectionAPI(id, reqHeader)
    if (action === 'accept') response = await acceptConnectionAPI(id, reqHeader)
    if (action === 'decline') response = await declineConnectionAPI(id, reqHeader)
    if (action === 'delete') response = await deleteConnectionAPI(id, reqHeader)
    setSaving(false)

    if (responseStatus(response) === 401) {
      setRelationship(previous)
      if (optimisticCountDelta) {
        setProfile((current) => ({ ...current, connectionCount: Math.max(0, (current?.connectionCount || 0) - optimisticCountDelta) }))
      }
      handleAuthFailure()
      return
    }
    if (responseStatus(response) === 200 || responseStatus(response) === 201) {
      const actualRelationship = response.data?.relationship || optimistic
      setRelationship(actualRelationship)
      const actualCountDelta = Number(actualRelationship === 'connected') - Number(previous === 'connected')
      if (actualCountDelta !== optimisticCountDelta) {
        setProfile((current) => ({ ...current, connectionCount: Math.max(0, (current?.connectionCount || 0) + actualCountDelta - optimisticCountDelta) }))
      }
      toast.success(action === 'accept' ? 'Connection accepted' : action === 'decline' ? 'Request declined' : action === 'delete' ? 'Connection removed' : 'Request sent')
      return
    }
    setRelationship(previous)
    if (optimisticCountDelta) {
      setProfile((current) => ({ ...current, connectionCount: Math.max(0, (current?.connectionCount || 0) - optimisticCountDelta) }))
    }
    toast.error(response?.response?.data?.message || 'Could not update connection')
  }

  const openMessage = async () => {
    if (messageBusy) return
    setMessageBusy(true)
    const response = await accessChatAPI({ senderId: id }, reqHeader)
    setMessageBusy(false)
    if (responseStatus(response) === 401) {
      handleAuthFailure()
      return
    }
    if (responseStatus(response) !== 200) {
      toast.error(response?.response?.data?.message || 'Could not open chat')
      return
    }
    if (Array.isArray(response.data?.users)) {
      setUserChat((current) => {
        const chats = Array.isArray(current) ? current : []
        return [response.data, ...chats.filter((chat) => chat._id !== response.data._id)]
      })
    }
    navigate('/user/message', { state: { openChatId: response.data._id } })
  }

  const retryProfile = () => setProfileAttempt((attempt) => attempt + 1)
  const retryPosts = () => setPostsAttempt((attempt) => attempt + 1)

  if (profileStatus === 'loading') {
    return (
      <main className="pp ln-user">
        <div className="pp-shell">
          <div className="pp-skeleton-header" aria-label="Loading profile">
            <div className="pp-skeleton pp-skeleton-avatar" />
            <div className="pp-skeleton-copy"><i /><i /><i /></div>
          </div>
          <div className="pp-skeleton-grid"><i /><i /><i /><i /><i /><i /></div>
        </div>
      </main>
    )
  }

  if (profileStatus === 'not-found') {
    return (
      <main className="pp ln-user">
        <div className="pp-shell"><div className="pp-state"><h1>Profile not found</h1><p>This LangNest user does not exist.</p></div></div>
      </main>
    )
  }

  if (profileStatus === 'error') {
    return (
      <main className="pp ln-user">
        <div className="pp-shell"><div className="pp-state"><h1>Couldn’t load profile</h1><p>{profileError}</p><button type="button" className="pp-retry" onClick={retryProfile}>Retry</button></div></div>
      </main>
    )
  }

  const initial = [...(profile.username || '?')][0].toUpperCase()
  const canRemove = relationship === 'connected'

  return (
    <main className="pp ln-user">
      <div className="pp-shell">
        <header className="pp-header">
          {profile.profile && !profileImageBroken
            ? <img className="pp-avatar" src={profile.profile} alt={`${profile.username}'s avatar`} onError={() => setProfileImageBroken(true)} />
            : <span className="pp-avatar" aria-hidden="true">{initial}</span>}
          <div>
            <div className="pp-name-row">
              <h1>{profile.username}</h1>
              {profile.isPremium && <span className="pp-pro" aria-label="PRO member">PRO</span>}
            </div>
            <div className="pp-stats" aria-label="Profile statistics">
              <span className="pp-stat"><strong>{profile.postCount}</strong> posts</span>
              {profile.connectionCount > 0
                ? <button type="button" className="pp-stat pp-stat-button" onClick={() => setShowConnections(true)}><strong>{profile.connectionCount}</strong> {profile.connectionCount === 1 ? 'connection' : 'connections'}</button>
                : <span className="pp-stat"><strong>0</strong> connections</span>}
              <span className="pp-stat"><strong>{profile.likeCount}</strong> likes</span>
            </div>
            {profile.selectedLanguage && <strong className="pp-language">{profile.selectedLanguage}</strong>}
            {profile.bio && <p className="pp-bio">{profile.bio}</p>}
            <div className="pp-actions">
              {relationship === 'none' && (
                <button type="button" className="pp-button pp-button-primary" aria-disabled={saving} onClick={() => changeRelationship('send', 'pending_sent')}>Connect</button>
              )}
              {relationship === 'pending_sent' && (
                <button type="button" className="pp-button pp-button-primary" aria-disabled={saving} onClick={() => changeRelationship('delete', 'none')}>Request sent</button>
              )}
              {relationship === 'pending_received' && (
                <>
                  <button type="button" className="pp-button pp-button-primary" aria-disabled={saving} onClick={() => changeRelationship('accept', 'connected')}>Accept</button>
                  <button type="button" className="pp-button pp-button-secondary" aria-disabled={saving} onClick={() => changeRelationship('decline', 'none')}>Decline</button>
                </>
              )}
              {canRemove && (
                <button type="button" className="pp-button pp-button-primary" aria-disabled={saving} onClick={() => {
                  if (window.confirm(`Remove connection with ${profile.username}?`)) changeRelationship('delete', 'none')
                }}>Connected</button>
              )}
              {relationship !== 'self' && (
                <button type="button" className="pp-button pp-button-secondary" aria-disabled={messageBusy} onClick={openMessage}>Message</button>
              )}
            </div>
          </div>
        </header>
        {showConnections && <ConnectionsModal userId={id} onClose={() => setShowConnections(false)} />}
        {viewerStart && (
          <ProfilePostViewer
            posts={posts}
            startId={viewerStart}
            username={profile.username}
            hasMore={Boolean(nextCursor)}
            loadingMore={postsStatus === 'loading-more'}
            onLoadMore={loadMore}
            onChange={(postId, patch) => setPosts((list) => list.map((item) => item._id === postId ? { ...item, ...patch } : item))}
            onClose={() => setViewerStart(null)}
          />
        )}

        <h2 className="pp-section-title">Posts</h2>
        {postsStatus === 'loading' && (
          <div className="pp-skeleton-grid" aria-label="Loading posts"><i /><i /><i /><i /><i /><i /></div>
        )}
        {postsStatus === 'not-found' && (
          <div className="pp-state"><h2>Profile not found</h2></div>
        )}
        {(postsStatus === 'ready' || postsStatus === 'loading-more' || postsStatus === 'load-error') && posts.length === 0 && (
          <div className="pp-state"><h2>{profile.username} hasn&apos;t posted yet</h2></div>
        )}
        {(postsStatus === 'ready' || postsStatus === 'loading-more' || postsStatus === 'load-error') && posts.length > 0 && (
          <>
            <div className="pp-grid">
              {posts.map((post) => {
                const image = post.imageUrl?.[0] || post.uploadImages?.[0] || ''
                const shortTitle = (post.title || '').length <= 24
                return (
                  <button
                    key={post._id}
                    type="button"
                    onClick={() => setViewerStart(post._id)}
                    className={`pp-tile ${image ? 'pp-tile-with-image' : ''}`}
                    aria-label={`Open post: ${post.title || 'Untitled post'}`}
                    aria-haspopup="dialog"
                  >
                    {image && <img className="pp-tile-image" src={image} alt="" />}
                    {image && <span className="pp-tile-scrim" aria-hidden="true" />}
                    <div className="pp-tile-body">
                      <div>
                        <h3 className="pp-tile-title">{post.title || 'Untitled post'}</h3>
                        {shortTitle && post.text && <p className="pp-tile-preview">{post.text}</p>}
                      </div>
                      <div className="pp-tile-meta">
                        <span>{post.likesCount || 0} likes</span>
                        <span>{post.commentsCount || 0} comments</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
            {postsStatus === 'load-error' && (
              <div className="pp-state" role="alert"><p>{postsError}</p><button type="button" className="pp-retry" onClick={loadMore}>Retry</button></div>
            )}
            {nextCursor && (
              <button type="button" className="pp-load" aria-disabled={postsStatus === 'loading-more'} onClick={loadMore}>
                {postsStatus === 'loading-more' ? 'Loading…' : 'Load more'}
              </button>
            )}
          </>
        )}
        {postsStatus === 'error' && (
          <div className="pp-state" role="alert"><h2>Couldn’t load posts</h2><p>{postsError}</p><button type="button" className="pp-retry" onClick={retryPosts}>Retry</button></div>
        )}
      </div>
    </main>
  )
}

function PublicProfile() {
  const { id } = useParams()
  const loggedIn = sessionStorage.getItem('userDetails')
  let selfId = ''
  try { selfId = JSON.parse(loggedIn || '{}')._id || '' } catch { selfId = '' }
  if (id && selfId && String(id) === String(selfId)) return <Navigate to="/user/profile" replace />
  return <PublicProfileInner key={id} id={id} />
}

export default PublicProfile
