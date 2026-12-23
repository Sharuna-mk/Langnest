import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchPeopleAPI } from '../../../services/allAPI'
import ProBadge from '../ui/ProBadge'

const MIN_QUERY = 2
const PREVIEW = 5

// The person's photo, or the first letter of their name (this sits inside a link, so it is not a link itself)
function PersonPhoto({ person }) {
  const [broken, setBroken] = useState(false)
  if (person.profile && !broken) {
    return <img src={person.profile} alt="" width="44" height="44" className="fd-photo" onError={() => setBroken(true)} />
  }
  return <span className="fd-photo" aria-hidden="true">{[...(person.username || '?')][0].toUpperCase()}</span>
}

function Person({ person }) {
  return (
    <li>
      <Link to={`/user/profile/${person._id}`} className="fd-person">
        <PersonPhoto person={person} />
        <span className="fd-person-text">
          <span className="fd-person-name">
            <b>{person.username}</b>
            {person.isPremium && <ProBadge />}
            {person.selectedLanguage && <small className="fd-tag">{person.selectedLanguage}</small>}
          </span>
          {person.bio && <span className="fd-person-bio">{person.bio}</span>}
        </span>
      </Link>
    </li>
  )
}

/**
 * The "People" section shown above the post results while someone searches.
 * People come from every language; people on the reader's language are listed first.
 *
 * @param {string} props.query The trimmed text in the search box
 * @param {string} props.token The sign-in token
 */
function PeopleResults({ query, token }) {
  const [sameLanguage, setSameLanguage] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [expandedFor, setExpandedFor] = useState('')
  const [result, setResult] = useState({ key: '', status: 'loading', people: [] })

  const searching = query.length >= MIN_QUERY
  // One key per search, so an answer to an older search is never shown for a newer one
  const key = `${query}|${sameLanguage}|${attempt}`

  useEffect(() => {
    if (!searching || !token) return
    let current = true
    const timer = setTimeout(async () => {
      const response = await searchPeopleAPI(query, sameLanguage, { Authorization: `Bearer ${token}` })
      if (!current) return
      if (response?.status === 200 && Array.isArray(response.data?.people)) {
        setResult({ key, status: 'ready', people: response.data.people })
      } else {
        setResult({ key, status: 'error', people: [] })
      }
    }, 300)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [searching, token, query, sameLanguage, key])

  if (!searching) return null

  const view = result.key === key ? result : { status: 'loading', people: [] }
  const expanded = expandedFor === query
  const visible = expanded ? view.people : view.people.slice(0, PREVIEW)
  const count = view.people.length

  return (
    <section className="fd-card fd-people" aria-labelledby="fd-people-title">
      <header>
        <h2 id="fd-people-title">People</h2>
        <label className="fd-switch">
          <input
            type="checkbox"
            role="switch"
            checked={sameLanguage}
            onChange={(event) => setSameLanguage(event.target.checked)}
          />
          <span>My language only</span>
        </label>
      </header>

      <div aria-live="polite">
        <p className="sr-only">
          {view.status === 'ready' && (count === 0 ? 'No people found' : `${count} ${count === 1 ? 'person' : 'people'} found`)}
        </p>

        {view.status === 'loading' && (
          <div aria-hidden="true">
            <div className="fd-person-ghost"><i /><span><i /><i /></span></div>
            <div className="fd-person-ghost"><i /><span><i /><i /></span></div>
            <div className="fd-person-ghost"><i /><span><i /><i /></span></div>
          </div>
        )}

        {view.status === 'error' && (
          <p className="fd-people-note" role="alert">
            Could not search people.{' '}
            <button type="button" className="fd-retry" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
          </p>
        )}

        {view.status === 'ready' && count === 0 && (
          <p className="fd-people-note">No people found for “{query}”.</p>
        )}

        {view.status === 'ready' && count > 0 && (
          <ul>
            {visible.map((person) => <Person key={person._id} person={person} />)}
          </ul>
        )}

        {view.status === 'ready' && !expanded && count > PREVIEW && (
          <button type="button" className="fd-people-more" onClick={() => setExpandedFor(query)}>
            Show all ({count})
          </button>
        )}
      </div>
    </section>
  )
}

export default PeopleResults
