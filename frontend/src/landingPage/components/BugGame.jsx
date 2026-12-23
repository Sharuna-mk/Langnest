import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import RobotArt from './RobotArt'
import { highlight } from './highlight'

// Keep code lines under 31 characters so they fit on a phone. "bug" is the line number.
// \u00a0 is a space that never breaks onto a new line, so short code in an answer stays together.
const bugs = [
  {
    file: 'total.js',
    language: 'JavaScript',
    code: `const prices = [5, 10, 15]
let sum = 0
for (let i = 0; i <= 3; i++) {
  sum += prices[i]
}`,
    bug: 3,
    hint: 'How many prices are in the list?',
    answer: 'The list ends at index 2, but i\u00a0<=\u00a03 also reads index 3. Use i\u00a0<\u00a0prices.length.',
  },
  {
    file: 'Counter.jsx',
    language: 'React',
    code: `const [n, setN] = useState(0)
const add = () => setN(n + 1)

return (
  <button onClick={add()}>
    {n}
  </button>
)`,
    bug: 5,
    hint: 'When does add run?',
    answer: 'add() runs on every render, not on click. Pass the function itself: onClick={add}.',
  },
  {
    file: 'average.py',
    language: 'Python',
    code: `scores = [70, 85, 90]
total = 0
for score in scores:
    total = score
average = total / len(scores)
print(average)`,
    bug: 4,
    hint: 'What is total after the loop ends?',
    answer: 'total is replaced each time, so only the last score is kept. Use total\u00a0+=\u00a0score.',
  },
]
const LAST = bugs.length - 1

const NEW_ROUND = { wrong: [], lastWrong: null, tries: 0, result: null }

/**
 * Moves the robot that peeks over the code window. Like the robot at the top of the page,
 * it never touches React state. Returns its controls, and stop() removes everything it started.
 */
const startBuddy = (stage, art) => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const target = { x: 0, y: 0, wink: 0, smile: 0, happy: 0 }
  const current = { ...target }
  const hop = { at: 0, height: 0, time: 1 }
  let shakeAt = 0
  let blinkAt = 0
  let frame = 0
  let last = 0
  let visible = false
  let stopped = false
  let blinkTimer
  let faceTimer

  const progress = (start, now, time) => (start ? Math.min(1, Math.max(0, (now - start) / time)) : 1)

  const draw = (now) => {
    const blink = progress(blinkAt, now, 170)
    const jump = progress(hop.at, now, hop.time)
    const shake = progress(shakeAt, now, 560)
    if (blink === 1) blinkAt = 0
    if (jump === 1) hop.at = 0
    if (shake === 1) shakeAt = 0
    art.draw({
      ...current,
      x: current.x + 0.8 * Math.sin(shake * Math.PI * 6) * (1 - shake),
      rise: -hop.height * Math.sin(Math.PI * jump),
      squash: 1 - 0.045 * Math.sin(2 * Math.PI * jump),
      lid: 1 - 0.94 * Math.sin(Math.PI * blink),
    })
  }

  const tick = (now) => {
    frame = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    let moving = false
    for (const key in current) {
      const distance = target[key] - current[key]
      current[key] += distance * (1 - Math.exp(-dt * (key === 'x' || key === 'y' ? 8 : 16)))
      if (Math.abs(distance) < 0.0015) current[key] = target[key]
      else moving = true
    }
    draw(now)
    if (moving || blinkAt || hop.at || shakeAt) wake()
  }

  const wake = () => {
    if (stopped) return
    if (calm.matches) {
      // the face still changes, but nothing moves
      Object.assign(current, target, { x: 0, y: 0 })
      blinkAt = hop.at = shakeAt = 0
      draw(0)
      return
    }
    if (frame || !visible || document.hidden) return
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(tick)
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

  const settle = () => {
    cancelAnimationFrame(frame)
    frame = 0
    blink()
    wake()
  }

  const face = (next) => {
    clearTimeout(faceTimer)
    Object.assign(target, { wink: 0, smile: 0, happy: 0 }, next)
  }
  const faceLater = (next, delay) => {
    faceTimer = setTimeout(() => {
      face(next)
      wake()
    }, delay)
  }
  const jump = (height, time) => Object.assign(hop, { at: performance.now(), height, time })

  const reactions = {
    wait: () => face({}),
    wrong: () => {
      face({ smile: -3 })
      shakeAt = performance.now()
      faceLater({}, 1100)
    },
    right: () => {
      face({ wink: 1, smile: 1.6 })
      jump(22, 460)
      faceLater({ smile: 1 }, 1500)
    },
    done: () => {
      face({ happy: 1, smile: 2 })
      jump(40, 620)
    },
  }

  const listeners = new AbortController()
  document.addEventListener('visibilitychange', settle, { signal: listeners.signal })
  calm.addEventListener('change', settle, { signal: listeners.signal })

  // rest while off screen
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    settle()
  })
  observer.observe(stage)
  draw(0)

  return {
    lookAt(x, y) {
      const box = stage.getBoundingClientRect()
      const dx = x - (box.left + box.width / 2)
      const dy = y - (box.top + box.height * 0.45)
      target.x = Math.min(1, Math.max(-1, (dx / (Math.abs(dx) + box.width)) * 1.25))
      target.y = Math.min(1, Math.max(-1, (dy / (Math.abs(dy) + box.width)) * 1.25))
      wake()
    },
    lookAhead() {
      target.x = 0
      target.y = 0
      wake()
    },
    react(name) {
      reactions[name]()
      wake()
    },
    stop() {
      stopped = true
      listeners.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(blinkTimer)
      clearTimeout(faceTimer)
    },
  }
}

const Icon = ({ good }) => (
  <svg className="lp-mark" viewBox="0 0 20 20" aria-hidden="true">
    <path d={good ? 'M4 10.5 8.2 15 16 5.5' : 'M5 5l10 10M15 5 5 15'} />
  </svg>
)

// What the game says. step, result and wrongLine decide which message it is.
const Note = ({ step, result, wrongLine }) => {
  const { hint, answer } = bugs[step]
  if (result) {
    return (
      <div className="lp-note is-good">
        <Icon good />
        <div>
          <p><strong>{result === 'found' ? 'That’s the bug.' : 'Here it is.'}</strong> {answer}</p>
          {step === LAST && <p className="lp-note-end">Nice work! Got a bug of your own?</p>}
        </div>
      </div>
    )
  }
  if (wrongLine) {
    return (
      <div className="lp-note is-bad">
        <Icon />
        <p><strong>Not line {wrongLine}.</strong> {hint}</p>
      </div>
    )
  }
  return <div className="lp-note"><p>Which line has the bug?</p></div>
}

function BugGame() {
  const [step, setStep] = useState(0)
  const [round, setRound] = useState(NEW_ROUND)
  const stage = useRef(null)
  const art = useRef(null)
  const buddy = useRef(null)
  const firstLines = useRef([])
  const focusFirstLine = useRef(false)

  // layout effect, so the first pose is set before the robot is painted
  useLayoutEffect(() => {
    buddy.current = startBuddy(stage.current, art.current)
    return () => buddy.current.stop()
  }, [])

  // after "Next bug" or "Play again", the keyboard starts at the first line
  useEffect(() => {
    if (!focusFirstLine.current) return
    focusFirstLine.current = false
    firstLines.current[step].focus()
  }, [step])

  const { wrong, lastWrong, tries, result } = round
  const finished = Boolean(result) && step === LAST

  const solve = (how) => {
    setRound({ ...round, result: how })
    if (step === LAST) buddy.current.react('done')
    else buddy.current.react(how === 'found' ? 'right' : 'wait')
  }

  const chooseLine = (line) => {
    if (result) return
    if (line === bugs[step].bug) {
      solve('found')
      return
    }
    setRound({ ...round, wrong: [...wrong, line], lastWrong: line, tries: tries + 1 })
    buddy.current.react('wrong')
  }

  // one button does "Show me", then "Next bug", then "Play again", so it never loses focus
  const handleAction = (e) => {
    if (e.detail > 1) return // the second half of a double click
    if (!result) {
      solve('shown')
      return
    }
    focusFirstLine.current = true
    setStep(finished ? 0 : step + 1)
    setRound(NEW_ROUND)
    buddy.current.react('wait')
  }

  const followPointer = (e) => buddy.current.lookAt(e.clientX, e.clientY)
  const followFocus = (e) => {
    const box = e.target.querySelector('code').getBoundingClientRect()
    buddy.current.lookAt(box.left + box.width / 2, box.top + box.height / 2)
  }
  const stopFollowing = () => buddy.current.lookAhead()

  return (
    <section className="lp-game">
      <div className="lp-wrap">
        <h2 className="lp-anim">Can You Spot The Bug?</h2>
        <p className="lp-sub lp-anim">Tap the line that breaks the code.</p>

        <div className="lp-game-stage lp-anim">
          <div className="lp-buddy" ref={stage} aria-hidden="true">
            <RobotArt ref={art} happyEyes />
          </div>

          <div className="lp-window">
            <div className="lp-bar">
              <span className="lp-dots" aria-hidden="true"><i /><i /><i /></span>
              <span className="lp-file">{bugs[step].file}</span>
              <span>{step + 1} of {bugs.length}</span>
            </div>

            {/* all bugs share one grid cell, so the window keeps the height of the longest */}
            <div
              className="lp-lines"
              onPointerMove={followPointer}
              onPointerDown={followPointer}
              onPointerLeave={stopFollowing}
              onFocus={followFocus}
              onBlur={stopFollowing}
            >
              {bugs.map(({ file, language, code, bug }, index) => (
                <div
                  key={file}
                  role="group"
                  aria-label={`${language} code in ${file}`}
                  className={`lp-snippet ${index === step ? 'is-shown' : ''}`}
                >
                  {code.split('\n').map((text, i) => {
                    const line = i + 1
                    if (!text) return <div key={line} className="lp-line-blank" aria-hidden="true"><span className="lp-line-number">{line}</span></div>
                    const isBug = index === step && Boolean(result) && line === bug
                    const isWrong = index === step && wrong.includes(line)
                    return (
                      <button
                        key={line}
                        ref={line === 1 ? (element) => { firstLines.current[index] = element } : undefined}
                        type="button"
                        className={`lp-line ${isBug ? 'is-good' : ''} ${isWrong ? 'is-bad' : ''}`}
                        aria-disabled={Boolean(result)}
                        tabIndex={result ? -1 : undefined}
                        onClick={() => chooseLine(line)}
                      >
                        <span className="lp-line-number" aria-hidden="true">
                          {isBug || isWrong ? <Icon good={isBug} /> : line}
                        </span>
                        <span className="lp-sr">Line {line}{isBug && ', the bug'}{isWrong && ', not the bug'}: </span>
                        <code>{highlight(text)}</code>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="lp-result">
              <div className="lp-notes">
                <div role="status"><Note step={step} result={result} wrongLine={lastWrong} /></div>
                {/* invisible copies of every message keep this area one height */}
                {bugs.map(({ file }, index) => (
                  <React.Fragment key={file}>
                    <div className="lp-note-size" aria-hidden="true"><Note step={index} wrongLine={8} /></div>
                    <div className="lp-note-size" aria-hidden="true"><Note step={index} result="found" /></div>
                  </React.Fragment>
                ))}
              </div>
              <div className="lp-actions">
                {finished && <Link className="lp-ask" to="/register">Share your bug</Link>}
                {(result || tries >= 2) && (
                  <button type="button" className={`lp-ask ${result && !finished ? '' : 'is-quiet'}`} onClick={handleAction}>
                    {!result ? 'Show me' : finished ? 'Play again' : 'Next bug'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default BugGame
