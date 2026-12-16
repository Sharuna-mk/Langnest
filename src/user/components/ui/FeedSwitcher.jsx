import React from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FEED_SWITCHER } from '../../constants/tracks'

// Horizontal, swipeable pill row to switch the feed track. Switching just changes
// the existing `:language` route param, so it reuses the current feed routing/API.
function FeedSwitcher() {
  const { language } = useParams()
  const navigate = useNavigate()
  const active = (language || 'global').toLowerCase()

  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-2.5">
      {FEED_SWITCHER.map((t) => {
        const isActive = active === t.value.toLowerCase()
        return (
          <button
            key={t.value}
            onClick={() => navigate(`/user/${t.value}/feed`)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 border ${
              isActive
                ? 'text-white border-transparent shadow'
                : 'text-gray-600 dark:text-gray-300 border-border dark:border-border-dark hover:border-accent'
            }`}
            style={isActive ? { backgroundColor: t.color } : undefined}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

export default FeedSwitcher
