import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FiCheck, FiX } from 'react-icons/fi'
import RobotArt from '../../../landingPage/components/RobotArt'
import { getTrack } from '../../constants/tracks'
import { StreakWeek } from './Streak'
import { days } from './format'
import './dailyBug.css'

// Robot faces (see RobotArt for what each value does)
const CALM = {}
const HAPPY = { happy: 1, smile: 2 }
const SAD = { smile: -3 }

function Status({ attempt, streak }) {
  const { result, wrongLines, hint, answer } = attempt
  if (result === 'found') {
    return (
      <>
        <p><b>That’s the bug.</b> {answer}</p>
        <p>Your streak is now {days(streak.current)}. A new bug arrives tomorrow.</p>
      </>
    )
  }
  if (result === 'shown') {
    return (
      <>
        <p><b>Here it is.</b> {answer}</p>
        <p>This one doesn’t count towards your streak.</p>
      </>
    )
  }
  if (wrongLines.length) {
    return <p className="db-bad"><b>Not line {wrongLines[wrongLines.length - 1]}.</b> {hint}</p>
  }
  return <p>Tap the line that breaks the code.</p>
}

function Puzzle({ data, pending, guess, reveal }) {
  const { language, puzzle, attempt, streak } = data
  const { result, wrongLines, bugLine } = attempt
  const robot = useRef(null)
  const frownTimer = useRef(null)
  const [motion, setMotion] = useState('')

  // Before paint, so the robot never shows its unposed face
  useLayoutEffect(() => {
    robot.current?.draw(result === 'found' ? HAPPY : CALM)
  }, [result])
  useEffect(() => () => clearTimeout(frownTimer.current), [])

  const pick = async (line) => {
    if (pending || result || wrongLines.includes(line)) return
    const next = await guess(line)
    if (!next) return
    if (next.attempt.result === 'found') {
      setMotion('db-hop')
    } else if (next.attempt.wrongLines.includes(line)) {
      clearTimeout(frownTimer.current)
      robot.current?.draw(SAD)
      setMotion('db-shake')
      frownTimer.current = setTimeout(() => robot.current?.draw(CALM), 1100)
    }
  }

  return (
    <section className="fd-card db" aria-labelledby="db-title" aria-busy={pending}>
      <header>
        <div>
          <h2 id="db-title">Today’s bug</h2>
          <p>{getTrack(language).label}, {puzzle.file}</p>
        </div>
        <div className={`db-bot ${motion}`} onAnimationEnd={() => setMotion('')} aria-hidden="true">
          <RobotArt ref={robot} happyEyes />
        </div>
      </header>

      <div className="db-code">
        <div>
          {puzzle.lines.map((text, index) => {
            const line = index + 1
            if (!text.trim()) {
              return <div key={`${puzzle.id}-${line}`} className="db-line" aria-hidden="true"><span>{line}</span></div>
            }
            const good = Boolean(result) && line === bugLine
            const bad = wrongLines.includes(line)
            return (
              <button
                key={`${puzzle.id}-${line}`}
                type="button"
                className={`db-line ${good ? 'db-good' : ''} ${bad ? 'db-wrong' : ''}`}
                aria-disabled={Boolean(result) || bad || pending}
                aria-label={`Line ${line}${good ? ', the bug' : bad ? ', not the bug' : ''}: ${text.trim()}`}
                onClick={() => pick(line)}
              >
                <span aria-hidden="true">{good ? <FiCheck /> : bad ? <FiX /> : line}</span>
                <code>{text}</code>
              </button>
            )
          })}
        </div>
      </div>

      <div className="db-foot">
        <div role="status"><Status attempt={attempt} streak={streak} /></div>
        {!result && wrongLines.length >= 2 && (
          <button type="button" className="db-quiet" disabled={pending} onClick={reveal}>Show me</button>
        )}
      </div>

      <div className="db-streak">
        <b>{streak.current} day streak</b>
        <StreakWeek week={streak.week} compact />
      </div>
    </section>
  )
}

// Today's bug at the top of the feed. Takes the object from useDailyBug.
function DailyBugCard({ bug }) {
  const { status, data, pending, guess, reveal, retry } = bug
  if (status === 'off') return null
  if (status === 'loading') {
    return (
      <div className="fd-card fd-ghost db-ghost" aria-hidden="true">
        <i /><i /><i />
      </div>
    )
  }
  if (status === 'error') {
    return (
      <section className="fd-card db db-error" aria-labelledby="db-title">
        <h2 id="db-title">Today’s bug didn’t load</h2>
        <p>Check your connection and try again.</p>
        <button type="button" className="fd-button" onClick={retry}>Try again</button>
      </section>
    )
  }
  return <Puzzle data={data} pending={pending} guess={guess} reveal={reveal} />
}

export default DailyBugCard
