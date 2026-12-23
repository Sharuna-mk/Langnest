import React, { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import RobotArt from './RobotArt'

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/**
 * Brings the robot to life. Movement is written straight to the elements,
 * not to React state, so the page does not re-render while the mouse moves.
 * Returns a function that removes everything it started.
 */
const startRobot = ({ hero, cta, bot, robot, art }) => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const noMouse = window.matchMedia('(hover: none)')
  const target = { x: 0, y: 0, near: 0, wink: 0 }
  const current = { x: 0, y: 0, near: 0, wink: 0 }
  let frame = 0
  let last = 0
  let speed = 3
  let blinkAt = 0
  let hopAt = 0
  let inside = false
  let onCta = false
  let visible = true
  let stopped = false
  let blinkTimer
  let glanceTimer
  let homeTimer

  const pose = (now) => {
    const blinkStep = blinkAt ? clamp((now - blinkAt) / 170, 0, 1) : 1
    const hopStep = hopAt ? clamp((now - hopAt) / 460, 0, 1) : 1
    if (blinkStep === 1) blinkAt = 0
    if (hopStep === 1) hopAt = 0
    const lid = 1 - 0.94 * Math.sin(Math.PI * blinkStep)
    const up = 24 * (1 - current.near) - 16 * Math.sin(Math.PI * hopStep)
    const squash = 1 - 0.045 * Math.sin(2 * Math.PI * hopStep)
    art.draw({ x: current.x, y: current.y, rise: up, squash, lid, wink: current.wink })
  }

  const tick = (now) => {
    frame = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    let moving = false
    for (const key in current) {
      const distance = target[key] - current[key]
      const rate = key === 'wink' ? 16 : key === 'near' ? Math.min(speed, 5) : speed
      current[key] += distance * (1 - Math.exp(-dt * rate))
      if (Math.abs(distance) < 0.0015) current[key] = target[key]
      else moving = true
    }
    pose(now)
    if (moving || blinkAt || hopAt) wake()
  }

  const wake = () => {
    if (stopped || frame || !visible || document.hidden || calm.matches) return
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // direction is measured from the middle of the face, and levels off with distance
  const lookAt = (x, y) => {
    const box = bot.getBoundingClientRect()
    const dx = x - (box.left + box.width / 2)
    const dy = y - (box.bottom - box.width * 0.46)
    const soft = box.width * 0.42
    target.x = clamp((dx / (Math.abs(dx) + soft)) * 1.25, -1, 1)
    target.y = clamp((dy / (Math.abs(dy) + soft)) * 1.25, -1, 1)
    target.near = 1 - clamp((Math.hypot(dx, dy) - box.width * 0.45) / (Math.max(window.innerWidth, 700) * 0.42), 0, 1)
    wake()
  }

  const goHome = () => {
    speed = 2.4
    target.x = 0
    target.y = 0
    target.near = 0
    wake()
  }

  // looks up at the button, winks and smiles wider
  const greet = (on) => {
    onCta = on
    target.wink = on ? 1 : 0
    if (on) {
      const box = cta.getBoundingClientRect()
      speed = 8
      lookAt(box.left + box.width / 2, box.top + box.height / 2)
      target.near = 1
    } else if (!inside) {
      goHome()
    }
    wake()
  }

  const blink = () => {
    clearTimeout(blinkTimer)
    if (stopped || !visible || document.hidden || calm.matches) return
    blinkTimer = setTimeout(() => {
      blinkAt = performance.now()
      wake()
      blink()
    }, 3000 + Math.random() * 3000)
  }

  // small looks around when there is no mouse to follow
  const glance = () => {
    clearTimeout(glanceTimer)
    if (stopped || !visible || document.hidden || calm.matches || !noMouse.matches) return
    glanceTimer = setTimeout(() => {
      if (!onCta) {
        speed = 4
        target.x = Math.random() * 1.6 - 0.8
        target.y = Math.random() * 1.1 - 0.7
        wake()
        clearTimeout(homeTimer)
        homeTimer = setTimeout(() => { if (!onCta) goHome() }, 1300)
      }
      glance()
    }, 4500 + Math.random() * 3500)
  }

  const settle = () => {
    cancelAnimationFrame(frame)
    frame = 0
    if (calm.matches) {
      Object.assign(current, { x: 0, y: 0, near: 0, wink: 0 })
      Object.assign(target, current)
      blinkAt = 0
      hopAt = 0
      pose(0)
      clearTimeout(blinkTimer)
      clearTimeout(glanceTimer)
      return
    }
    blink()
    glance()
    wake()
  }

  const resettle = () => {
    goHome()
    settle()
  }
  const isTouch = (e) => e.pointerType === 'touch'

  // one signal removes every listener below
  const listeners = new AbortController()
  const on = (element, type, handler) => element.addEventListener(type, handler, { signal: listeners.signal })

  on(hero, 'pointermove', (e) => {
    if (isTouch(e) || onCta) return
    inside = true
    speed = 8
    lookAt(e.clientX, e.clientY)
  })
  on(hero, 'pointerleave', (e) => {
    if (isTouch(e)) return
    inside = false
    if (!onCta) goHome()
  })
  on(hero, 'pointerdown', (e) => {
    if (!isTouch(e)) return
    clearTimeout(homeTimer)
    speed = 8
    lookAt(e.clientX, e.clientY)
    target.near = 1
    homeTimer = setTimeout(() => { if (!onCta) goHome() }, 2200)
  })
  on(cta, 'pointerenter', (e) => { if (!isTouch(e)) greet(true) })
  on(cta, 'pointerleave', (e) => { if (!isTouch(e)) greet(false) })
  on(cta, 'focus', () => greet(true))
  on(cta, 'blur', () => greet(false))
  on(robot, 'click', () => {
    hopAt = performance.now()
    wake()
  })
  on(document, 'visibilitychange', settle)
  on(calm, 'change', resettle)
  on(noMouse, 'change', resettle)

  // rest while the hero is off screen
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    settle()
  })
  observer.observe(hero)

  pose(0)
  settle()

  return () => {
    stopped = true
    listeners.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    clearTimeout(blinkTimer)
    clearTimeout(glanceTimer)
    clearTimeout(homeTimer)
  }
}

// Decorations for the hero background: positions, sizes and timings are fixed so the page never jumps
const FX_CODE = [
  { text: '</>', style: { left: '9%', top: '28%', '--d': '15s' } },
  { text: '{ }', style: { left: '86%', top: '22%', '--d': '18s', '--delay': '-5s' } },
  { text: '=>', style: { left: '18%', top: '62%', '--d': '16s', '--delay': '-9s' } },
  { text: '[ ]', style: { left: '80%', top: '58%', '--d': '20s', '--delay': '-3s' } },
  { text: '#', style: { left: '30%', top: '14%', '--d': '17s', '--delay': '-11s' } },
  { text: '()', style: { left: '68%', top: '12%', '--d': '19s', '--delay': '-7s' } },
]

function RobotHero() {
  const hero = useRef(null)
  const cta = useRef(null)
  const bot = useRef(null)
  const robot = useRef(null)
  const art = useRef(null)

  // layout effect, so the first pose is set before the robot is painted
  useLayoutEffect(() => startRobot({
    hero: hero.current,
    cta: cta.current,
    bot: bot.current,
    robot: robot.current,
    art: art.current,
  }), [])

  return (
    <section className="lp-hero" ref={hero}>
      <div className="lp-fx" aria-hidden="true">
        <span className="lp-orb lp-orb-1" />
        <span className="lp-orb lp-orb-2" />
        <span className="lp-orb lp-orb-3" />
        {FX_CODE.map(({ text, style }) => <b key={text} className="lp-sym" style={style}>{text}</b>)}
      </div>
      <h1>Where Developers Ask, Learn, and Grow Together.</h1>
      <p>
        Stuck on a bug? Ask. Cracked it? Share it. <br />
        Python, Java, JavaScript and more, learned faster together.
      </p>
      <Link className="lp-cta" to="/register" ref={cta}>
        <span>
          Get started
          <svg viewBox="0 0 18 14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 7h15M10 1l6 6-6 6" />
          </svg>
        </span>
      </Link>

      <div className="lp-bot" ref={bot}>
        <button type="button" className="lp-robot" ref={robot} aria-label="Smiling robot holding a magnifying glass. Press to make it bounce.">
          <RobotArt ref={art} />
        </button>
      </div>
    </section>
  )
}

export default RobotHero
