import React, { useEffect, useState } from 'react'
import useReveal from '../hooks/useReveal'

/**
 * Animated count-up number that runs once when scrolled into view.
 *
 * Props:
 *  - end: target number
 *  - duration: ms (default 1800)
 *  - prefix / suffix: strings rendered around the number (e.g. '+', 'k')
 *  - decimals: fixed decimal places
 *  - className
 */
function CountUp({ end = 0, duration = 1800, prefix = '', suffix = '', decimals = 0, className = '' }) {
  const { ref, inView } = useReveal({ threshold: 0.4 })
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView) return

    // Respect reduced-motion: jump straight to the final value.
    const prefersReduced = typeof window !== 'undefined'
      && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setValue(end)
      return
    }

    let raf
    let start
    const step = (ts) => {
      if (start === undefined) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(end * eased)
      if (progress < 1) raf = requestAnimationFrame(step)
      else setValue(end)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, end, duration])

  const display = value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })

  return (
    <span ref={ref} className={className}>
      {prefix}{display}{suffix}
    </span>
  )
}

export default CountUp
