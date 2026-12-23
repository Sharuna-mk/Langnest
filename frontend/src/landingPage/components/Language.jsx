import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { highlight } from './highlight'
import java from '../../assets/landing/java.png'
import javascript from '../../assets/landing/javascript.png'
import python from '../../assets/landing/python.png'

// Sample questions, not real posts. Keep code lines under 35 characters so they fit on a phone.
const languages = [
  {
    id: 'java',
    name: 'Java',
    logos: [java],
    file: 'Match.java',
    question: 'Why does == say two equal strings are different?',
    code: `String a = "nest";
String b = input.nextLine();

if (a.equals(b)) {
    System.out.println("Match");
}`,
    answer: '== checks whether both are the same object in memory. Use equals() to compare the text itself.',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    logos: [javascript],
    file: 'scores.js',
    question: 'Why does sort() put 100 before 20?',
    code: `const scores = [5, 100, 20]

scores.sort()
// [100, 20, 5]

scores.sort((a, b) => a - b)
// [5, 20, 100]`,
    answer: 'sort() compares values as text unless you tell it otherwise. Pass a compare function to sort by number.',
  },
  {
    id: 'python',
    name: 'Python',
    logos: [python],
    file: 'tags.py',
    question: 'Why does my function remember the last list?',
    code: `def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags`,
    answer: 'A default like tags=[] is created once and shared by every call. Start with None and make a new list inside.',
  },
]

function Language() {
  const [selected, setSelected] = useState('java')
  const tabs = useRef({})

  // arrow keys move between languages, as in any set of tabs
  const handleKeyDown = (e) => {
    const index = languages.findIndex(({ id }) => id === selected)
    const last = languages.length - 1
    const next = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowRight: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const { id } = languages[next]
    setSelected(id)
    tabs.current[id].focus()
  }

  return (
    <div className="lp-over">
      <div className="lp-wrap">
        <h2 className="lp-anim">Begin With The Stack You Love..</h2>
        <p className="lp-sub lp-anim">Pick a language to see the kind of question you can ask.</p>

        <div className="lp-editor lp-anim">
          <div className="lp-tabs" role="tablist" aria-label="Languages" onKeyDown={handleKeyDown}>
            {languages.map(({ id, name, logos }) => (
              <button
                key={id}
                ref={(element) => { tabs.current[id] = element }}
                type="button"
                role="tab"
                id={`lp-tab-${id}`}
                className="lp-tab"
                aria-selected={id === selected}
                aria-controls={`lp-panel-${id}`}
                tabIndex={id === selected ? 0 : -1}
                onClick={() => setSelected(id)}
              >
                <span className="lp-tab-logo">
                  {logos.map((src) => <img key={src} src={src} alt="" />)}
                </span>
                {name}
              </button>
            ))}
          </div>

          {/* every panel shares one grid cell, so the height never changes between languages */}
          <div className="lp-panels">
            {languages.map(({ id, name, file, question, code, answer }) => (
              <div
                key={id}
                role="tabpanel"
                id={`lp-panel-${id}`}
                aria-labelledby={`lp-tab-${id}`}
                className={`lp-panel ${id === selected ? 'is-shown' : ''}`}
              >
                <div className="lp-bar">
                  <span className="lp-dots" aria-hidden="true"><i /><i /><i /></span>
                  <span className="lp-file">{file}</span>
                  <span>Example</span>
                </div>
                <h3>{question}</h3>
                <pre className="lp-code"><code>{highlight(code)}</code></pre>
                <p>{answer}</p>
                <Link className="lp-ask" to="/register">Ask about {name}</Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Language
