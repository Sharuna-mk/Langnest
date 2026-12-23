import React from 'react'
import userlogo from '../../../assets/user.webp'

const SIZES = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-14 h-14', xl: 'w-24 h-24' }

// Consistent avatar with graceful fallback and optional ring.
function Avatar({ src, alt = '', size = 'md', ring = false, className = '' }) {
  return (
    <img
      src={src || userlogo}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={(e) => { if (e.currentTarget.src !== userlogo) e.currentTarget.src = userlogo }}
      className={`${SIZES[size] || SIZES.md} rounded-full object-cover bg-gray-200 dark:bg-gray-700 ${ring ? 'ring-2 ring-accent/60' : ''} ${className}`}
    />
  )
}

export default Avatar
