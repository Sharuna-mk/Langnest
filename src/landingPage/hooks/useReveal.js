import { useEffect, useRef, useState } from 'react'

/**
 * Reveal-on-scroll hook backed by IntersectionObserver.
 * Returns a ref to attach to an element and `inView` which flips to true
 * once (and stays true) when the element enters the viewport.
 *
 * No dependencies, no scroll listeners — the observer disconnects after
 * the element is revealed, so there is zero ongoing cost.
 */
export default function useReveal({ threshold = 0.15, rootMargin = '0px 0px -10% 0px' } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Fallback for very old browsers: reveal immediately.
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
          }
        })
      },
      { threshold, rootMargin }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [threshold, rootMargin])

  return { ref, inView }
}
