import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FiSettings } from 'react-icons/fi'
import { toast } from 'sonner'
import { getPublicProfileAPI } from '../../../services/allAPI'
import ConnectionsModal from './ConnectionsModal'
import ProfileCard from './ProfileCard'
import ProfileSidebar from './ProfileSidebar'
import ProfileSkeleton from './ProfileSkeleton'
import StatsCard from './StatsCard'
import { cleanBio, copyText, formatJoined, readSessionUser } from './profileUtils'

/**
 * Header of the signed-in user's own profile: identity card, learning stats and shortcuts.
 *
 * @param {object}   props.userData   The user from GET /api/userData (kept by Profile, so edits show at once)
 * @param {object}   props.streak     What useDailyBug returns ({ status, data, retry })
 * @param {number}   props.refreshKey Changes when the counts should be fetched again (for example the post count)
 * @param {Function} props.onEdit     Opens the edit profile dialog
 * @param {node}     props.children   Shown under the stats, in the main column (the activity list)
 */
function ProfileHeader({ userData, streak, refreshKey = 0, onEdit, children }) {
  const [session] = useState(readSessionUser)
  const [token] = useState(() => sessionStorage.getItem('token') || '')
  const [profile, setProfile] = useState(null)
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  const [brokenPhoto, setBrokenPhoto] = useState('')
  const [showConnections, setShowConnections] = useState(false)

  const userId = userData?._id || session._id

  // Connection count, post count and join date come from the public profile of this same user
  useEffect(() => {
    if (!userId || !token) return
    let active = true
    getPublicProfileAPI(userId, { Authorization: `Bearer ${token}` }).then((response) => {
      if (!active) return
      if (response?.status === 200 && response.data) {
        setProfile(response.data)
        setStatus('ready')
      } else {
        // a failed refresh keeps the numbers already on screen
        setStatus((current) => (current === 'ready' ? current : 'error'))
      }
    })
    return () => { active = false }
  }, [userId, token, attempt, refreshKey])

  const retry = () => {
    setStatus('loading')
    setAttempt((count) => count + 1)
  }

  // Edited values win once the user is loaded; until then fall back to the live profile, then the sign-in data
  const userLoaded = Boolean(userData?.email)
  const source = userLoaded ? userData : { ...session, ...(profile || {}) }
  const username = source.username || ''
  const photo = source.profile && source.profile !== brokenPhoto ? source.profile : ''
  const isPremium = Boolean(profile?.isPremium ?? session.isPremium)

  const share = async () => {
    const url = `${window.location.origin}/user/profile/${userId}`
    if (await copyText(url)) toast.success('Profile link copied')
    else toast.error(`Could not copy the link. Your profile link is ${url}`, { duration: 10000 })
  }

  if (!username) return <ProfileSkeleton />

  return (
    <section
      aria-labelledby="profile-name"
      className="mx-auto mt-6 grid w-full max-w-5xl min-w-0 gap-4 sm:mt-10 lg:grid-cols-3"
    >
      {/* phones have no sidebar, so Settings sits at the top of the profile, like Instagram */}
      <div className="flex items-center justify-end sm:hidden lg:col-span-3">
        <Link
          to="/user/setting"
          aria-label="Settings"
          className="grid h-10 w-10 place-items-center rounded-full text-zinc-800 hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
        >
          <FiSettings className="h-6 w-6" aria-hidden="true" />
        </Link>
      </div>
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <ProfileCard
          username={username}
          bio={cleanBio(source.bio)}
          photo={photo}
          onPhotoError={() => setBrokenPhoto(source.profile)}
          isPremium={isPremium}
          language={source.selectedLanguage}
          counts={{
            status,
            connections: profile?.connectionCount ?? 0,
            posts: profile?.postCount ?? 0,
            likes: profile?.likeCount ?? 0,
            joined: formatJoined(profile?.joinedAt),
            onRetry: retry,
            onOpenConnections: () => setShowConnections(true),
          }}
          onEdit={onEdit}
          onShare={share}
        />
        <StatsCard streak={streak} />
        {children}
      </div>
      <ProfileSidebar language={source.selectedLanguage} />
      {showConnections && <ConnectionsModal userId={userId} onClose={() => setShowConnections(false)} />}
    </section>
  )
}

export default ProfileHeader
