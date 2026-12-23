import React, { useEffect, useRef, useState } from 'react'
import { GoLightBulb } from 'react-icons/go'

// Lightweight learning-reaction picker (coding domain).
// No backend endpoint exists yet, so selections are kept in local/optimistic
// state. Wiring later only means swapping the onReact handler for an API call.
const REACTIONS = [
  { key: 'helpful',      label: 'Helpful',       emoji: '💡' },
  { key: 'clean',        label: 'Clean code',    emoji: '✨' },
  { key: 'good-practice',label: 'Good practice', emoji: '✅' },
  { key: 'well-explained',label: 'Well explained',emoji: '📘' },
  { key: 'useful-snippet',label: 'Useful snippet',emoji: '📌' },
]

function LearningReactions({ counts = {}, mine = null, onReact }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const active = REACTIONS.find((r) => r.key === mine)

  const pick = (key) => {
    onReact?.(key === mine ? null : key)
    setOpen(false)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${active ? 'text-amber-500' : 'text-gray-500 dark:text-gray-400 hover:text-amber-500'}`}
      >
        <span className="text-lg">{active ? active.emoji : <GoLightBulb className="text-xl" />}</span>
        <span>{active ? active.label : 'React'}</span>
        {total > 0 && <span className="text-xs opacity-70">{total}</span>}
      </button>

      {open && (
        <div className="absolute bottom-full left-0 mb-2 z-20 flex gap-1 rounded-full bg-white dark:bg-gray-800 px-2 py-1.5 shadow-[var(--shadow-pop)] border border-border dark:border-border-dark ln-fade-up">
          {REACTIONS.map((r) => (
            <button
              key={r.key}
              type="button"
              title={r.label}
              onClick={() => pick(r.key)}
              className={`flex items-center justify-center w-9 h-9 rounded-full text-xl transition-transform hover:scale-125 ${mine === r.key ? 'bg-amber-100 dark:bg-amber-500/20 scale-110' : ''}`}
            >
              {r.emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default LearningReactions
