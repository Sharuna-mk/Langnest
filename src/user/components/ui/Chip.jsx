import React from 'react'
import { getTrack, getLevel } from '../../constants/tracks'

// Generic pill. `color` tints the dot + soft background.
export function Chip({ label, color = '#66c2dd', dot = true, className = '', onClick }) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${onClick ? 'cursor-pointer' : ''} ${className}`}
      style={{ backgroundColor: `${color}1f`, color }}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {label}
    </span>
  )
}

// Track (coding-language) chip derived from a post's `language` field.
export function TrackChip({ value, className = '', onClick }) {
  const t = getTrack(value)
  return <Chip label={`${t.emoji} ${t.label}`} color={t.color} dot={false} className={className} onClick={onClick} />
}

// Skill-level chip — renders nothing if the post carries no level.
export function LevelChip({ value, className = '' }) {
  const lvl = getLevel(value)
  if (!lvl) return null
  return <Chip label={lvl.label} color={lvl.color} className={className} />
}

// Hashtag / learning tag.
export function TagChip({ tag, className = '', onClick }) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-accent bg-accent/10 hover:bg-accent/20 transition-colors ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      #{String(tag).replace(/^#/, '')}
    </span>
  )
}

export default Chip
