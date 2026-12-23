import React, { useId, useImperativeHandle, useRef } from 'react'
import robotBody from '../../assets/landing/robot-body.png'
import robotGlass from '../../assets/landing/robot-glass.png'

// SVG transform that scales around a point
const scaleAbout = (x, y, sx, sy) => `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`

/**
 * The robot's picture layers and face.
 * The ref gives one method, draw(pose), which writes a pose straight to the elements:
 *   x, y    where it looks, from -1 to 1
 *   rise    how far it sits below its highest point
 *   squash  vertical stretch, 1 is normal
 *   lid     how open the eyes are, 1 is open
 *   wink    0 to 1
 *   smile   0 is normal, above 0 is wider, below 0 is smaller
 *   happy   0 to 1, needs the happyEyes prop
 */
function RobotArt({ ref, happyEyes = false }) {
  const head = useRef(null)
  const glass = useRef(null)
  const eyes = useRef(null)
  const mouth = useRef(null)
  const eyeLeft = useRef(null)
  const eyeRight = useRef(null)
  const winkEye = useRef(null)
  const happyPair = useRef(null)
  const id = useId()

  useImperativeHandle(ref, () => ({
    draw({ x = 0, y = 0, rise = 0, squash = 1, lid = 1, wink = 0, smile = wink, happy = 0 }) {
      const open = lid * (1 - happy)
      head.current.style.transform = `translate(${((x * 12) / 4.29).toFixed(3)}%,${(rise / 3.49).toFixed(3)}%) rotate(${(x * 4).toFixed(3)}deg) scaleY(${squash.toFixed(3)})`
      glass.current.style.transform = `rotate(${(x * 2.2).toFixed(3)}deg)`
      eyes.current.setAttribute('transform', `translate(${(x * 14).toFixed(2)} ${(y * 12).toFixed(2)})`)
      mouth.current.setAttribute('transform', `translate(${(x * 7).toFixed(2)} ${(y * 5).toFixed(2)}) ${scaleAbout(216, 206, 1 + 0.13 * smile, 1 + 0.1 * smile)}`)
      eyeLeft.current.setAttribute('transform', scaleAbout(165, 142, 1, happy ? Math.max(0.001, open) : lid))
      eyeRight.current.setAttribute('transform', scaleAbout(261, 142, 1, Math.max(0.001, open * (1 - wink))))
      winkEye.current.setAttribute('transform', scaleAbout(259, 142, Math.max(0.001, wink), Math.max(0.001, wink)))
      happyPair.current?.setAttribute('transform', scaleAbout(213, 146, 1, Math.max(0.001, happy)))
    },
  }), [])

  return (
    <span className="lp-robot-head" ref={head}>
      <img className="lp-robot-body" src={robotBody} alt="" />
      <svg viewBox="0 0 429 349" aria-hidden="true">
        <defs>
          <clipPath id={`${id}-screen`}>
            <path d="M150 93C185 88 245 88 282 93C312 98 330 130 330 178C330 226 314 250 284 260C248 266 190 266 150 263C112 254 98 222 98 178C98 130 114 99 150 93Z" />
          </clipPath>
          <radialGradient id={`${id}-glow`} cx=".28" cy=".74" r=".5">
            <stop offset="0" stopColor="#93d9d5" />
            <stop offset="1" stopColor="#2bced2" />
          </radialGradient>
        </defs>
        <g clipPath={`url(#${id}-screen)`}>
          <g ref={mouth}>
            <path d="M172 190C190 221 234 220 249 202" fill="none" stroke="#2ac9cd" strokeWidth="15.5" strokeLinecap="round" />
          </g>
          <g ref={eyes}>
            <g ref={eyeLeft}>
              <ellipse cx="165" cy="142" rx="32.5" ry="30" transform="rotate(-18 165 142)" fill={`url(#${id}-glow)`} />
            </g>
            <g ref={eyeRight}>
              <ellipse cx="261" cy="142" rx="32.5" ry="30" transform="rotate(18 261 142)" fill={`url(#${id}-glow)`} />
            </g>
            <g ref={winkEye}>
              <path d="M273 128 244 145.5 273 157" fill="none" stroke="#45d3d6" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {happyEyes && (
              <g ref={happyPair}>
                <path d="M139 155C148 124 182 124 191 155M235 155C244 124 278 124 287 155" fill="none" stroke="#45d3d6" strokeWidth="13" strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>
      </svg>
      <img className="lp-robot-glass" ref={glass} src={robotGlass} alt="" />
    </span>
  )
}

export default RobotArt
