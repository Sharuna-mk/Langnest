import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

/**
 * Slim sticky CTA bar shown only on mobile, after the user scrolls past the
 * hero. Links to the existing /register flow. Hidden on md+ (desktop has the
 * header CTA permanently visible).
 */
function StickyCTA() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className={`md:hidden fixed inset-x-0 bottom-0 z-[140] px-4 pb-4 transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#010336]/90 px-4 py-3 shadow-2xl shadow-black/40 backdrop-blur-md">
        <span className="text-sm font-medium text-white">Ready to start learning?</span>
        <Link
          to="/register"
          className="btn-shine relative overflow-hidden rounded-xl bg-gradient-to-r from-teal-400 via-blue-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Get Started
        </Link>
      </div>
    </div>
  )
}

export default StickyCTA
