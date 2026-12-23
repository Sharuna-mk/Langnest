import { useEffect, useRef } from 'react'

// A colored light that follows the pointer, shifting hue as the page scrolls, plus a scroll progress bar.
// Mouse-only: skipped on touch screens and for visitors who asked for less motion.
function CursorGlow() {
  const glow = useRef(null)
  const dot = useRef(null)
  const bar = useRef(null)

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const progress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    }
    const paintBar = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${progress()})`
    }
    paintBar()
    window.addEventListener('scroll', paintBar, { passive: true })
    window.addEventListener('resize', paintBar)

    let frame = 0
    const target = { x: window.innerWidth / 2, y: window.innerHeight / 3 }
    const glowAt = { ...target }
    const dotAt = { ...target }
    let seen = false

    const move = (event) => {
      target.x = event.clientX
      target.y = event.clientY
      if (!seen) {
        seen = true
        glowAt.x = dotAt.x = target.x
        glowAt.y = dotAt.y = target.y
        if (glow.current) glow.current.style.opacity = '1'
        if (dot.current) dot.current.style.opacity = '1'
      }
    }
    const leave = () => {
      seen = false
      if (glow.current) glow.current.style.opacity = '0'
      if (dot.current) dot.current.style.opacity = '0'
    }

    const tick = () => {
      // the light trails the pointer, the dot is quicker
      glowAt.x += (target.x - glowAt.x) * 0.12
      glowAt.y += (target.y - glowAt.y) * 0.12
      dotAt.x += (target.x - dotAt.x) * 0.35
      dotAt.y += (target.y - dotAt.y) * 0.35
      // teal at the top of the page, through blue and violet, to pink at the bottom
      const hue = 175 + progress() * 160
      if (glow.current) {
        glow.current.style.transform = `translate3d(${glowAt.x - 260}px, ${glowAt.y - 260}px, 0)`
        glow.current.style.setProperty('--glow-hue', hue.toFixed(0))
      }
      if (dot.current) {
        dot.current.style.transform = `translate3d(${dotAt.x - 14}px, ${dotAt.y - 14}px, 0)`
        dot.current.style.setProperty('--glow-hue', hue.toFixed(0))
      }
      frame = requestAnimationFrame(tick)
    }

    if (canHover && !calm) {
      window.addEventListener('pointermove', move, { passive: true })
      document.documentElement.addEventListener('pointerleave', leave)
      frame = requestAnimationFrame(tick)
    }

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', paintBar)
      window.removeEventListener('resize', paintBar)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <div className="lp-progress" aria-hidden="true"><span ref={bar} /></div>
      <div className="lp-glow" ref={glow} aria-hidden="true" />
      <div className="lp-dot" ref={dot} aria-hidden="true" />
    </>
  )
}

export default CursorGlow
