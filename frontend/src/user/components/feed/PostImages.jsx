import React, { useRef, useState } from 'react'
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import Zoom from 'react-medium-image-zoom'
import 'react-medium-image-zoom/dist/styles.css'

// Shows every picture whole, one at a time. Swipe, scroll or use the arrows for the next.
function PostImages({ images, title }) {
  const [current, setCurrent] = useState(0)
  const trackRef = useRef(null)
  const many = images.length > 1

  const goTo = (index) => {
    const track = trackRef.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollTo({ left: index * track.clientWidth, behavior: calm ? 'auto' : 'smooth' })
  }

  const handleScroll = ({ currentTarget: track }) => setCurrent(Math.round(track.scrollLeft / track.clientWidth))

  return (
    <div className="fd-images">
      <div className="fd-track" ref={trackRef} onScroll={many ? handleScroll : undefined}>
        {images.map((url, index) => (
          <div key={url}>
            <Zoom>
              <img src={url} alt={`${title}, picture ${index + 1} of ${images.length}`} loading="lazy" />
            </Zoom>
          </div>
        ))}
      </div>
      {many && (
        <>
          <span className="fd-count" aria-hidden="true">{current + 1} / {images.length}</span>
          {current > 0 && (
            <button type="button" className="fd-prev" aria-label="Previous picture" onClick={() => goTo(current - 1)}>
              <FiChevronLeft aria-hidden="true" />
            </button>
          )}
          {current < images.length - 1 && (
            <button type="button" className="fd-next" aria-label="Next picture" onClick={() => goTo(current + 1)}>
              <FiChevronRight aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default PostImages
