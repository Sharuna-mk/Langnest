import React, { useState } from 'react'
import { Link } from 'react-router-dom'

// The person's photo, or the first letter of their name
function UserPhoto({ user, small = false }) {
  const [broken, setBroken] = useState(false)
  const name = user?.username || '?'
  const className = `fd-photo ${small ? 'fd-small' : ''}`
  const photo = user?.profile && !broken
    ? <img src={user.profile} alt="" className={className} onError={() => setBroken(true)} />
    : <span className={className} aria-hidden="true">{[...name][0].toUpperCase()}</span>

  if (!user?._id) return photo
  return <Link to={`/user/profile/${user._id}`} aria-label={`Open ${name}'s profile`}>{photo}</Link>
}

export default UserPhoto
