import React, { useState } from 'react'
import { HiOutlineUserGroup } from 'react-icons/hi2'
import { FiCalendar, FiZap, FiAward } from 'react-icons/fi'
import { getTrack } from '../constants/tracks'
import { Chip } from '../components/ui/Chip'
import Avatar from '../components/ui/Avatar'

// All seed data — these features have no backend endpoint yet. // TODO: backend
const CLUBS = [
  { name: 'React Builders', track: 'react', members: 4820, desc: 'Hooks, patterns & component design.' },
  { name: 'Pythonistas', track: 'python', members: 6310, desc: 'Scripts, data & clean code.' },
  { name: 'Node Crew', track: 'node.js', members: 2150, desc: 'APIs, streams & the event loop.' },
  { name: 'CSS Wizards', track: 'htmlcss', members: 3380, desc: 'Layouts, animation & design systems.' },
]
const CIRCLES = [
  { name: 'Daily Code Review', cadence: 'Every day · 8pm', spots: '6/10' },
  { name: 'Algo Practice Pod', cadence: 'Mon & Thu', spots: '4/8' },
  { name: 'Pair Programming', cadence: 'Weekends', spots: '12/12' },
]
const EVENTS = [
  { title: 'Live: Build a REST API', when: 'Jun 20 · 6:00 PM', host: 'Node Crew' },
  { title: 'CSS Layout Workshop', when: 'Jun 22 · 5:00 PM', host: 'CSS Wizards' },
]
const SPOTLIGHTS = [
  { name: 'Aisha K.', track: 'react', note: 'Top contributor this week — 32 helpful answers.' },
  { name: 'Diego M.', track: 'python', note: 'Longest streak: 48 days posting.' },
]

function Section({ icon, title, children }) {
  return (
    <section className="mb-8">
      <h2 className="flex items-center gap-2 text-lg font-bold mb-3 px-1">{icon}{title}</h2>
      {children}
    </section>
  )
}

function Communities() {
  const [joined, setJoined] = useState({}) // local-only

  return (
    <div className="w-full max-w-3xl pt-6 pb-10 px-4">
      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <HiOutlineUserGroup className="text-accent" /> Communities
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Join clubs, practice circles, challenges and events.</p>
      </header>

      <Section icon={<HiOutlineUserGroup className="text-accent" />} title="Language clubs">
        <div className="grid sm:grid-cols-2 gap-3">
          {CLUBS.map((c) => {
            const t = getTrack(c.track)
            return (
              <div key={c.name} className="ln-card bg-white dark:bg-surface-dark p-4" style={{ borderTop: `3px solid ${t.color}` }}>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{t.emoji}</span>
                  <Chip label={t.label} color={t.color} dot={false} />
                </div>
                <h3 className="font-bold mt-2">{c.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{c.desc}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-500">{c.members.toLocaleString()} members</span>
                  <button
                    onClick={() => setJoined((j) => ({ ...j, [c.name]: !j[c.name] }))}
                    className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                      joined[c.name] ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200' : 'bg-accent text-white hover:opacity-90'
                    }`}
                  >
                    {joined[c.name] ? 'Joined' : 'Join'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      <Section icon={<FiZap className="text-accent" />} title="Practice circles">
        <div className="space-y-2">
          {CIRCLES.map((c) => (
            <div key={c.name} className="ln-card bg-white dark:bg-surface-dark flex items-center justify-between p-3">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-xs text-gray-500">{c.cadence}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{c.spots} spots</span>
                <button className="px-4 py-1.5 rounded-full bg-accent text-white text-sm font-semibold hover:opacity-90">Request</button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section icon={<FiCalendar className="text-accent" />} title="Upcoming events">
        <div className="grid sm:grid-cols-2 gap-3">
          {EVENTS.map((e) => (
            <div key={e.title} className="ln-card bg-white dark:bg-surface-dark p-4">
              <p className="text-xs text-accent font-semibold">{e.when}</p>
              <h3 className="font-bold mt-1">{e.title}</h3>
              <p className="text-xs text-gray-500 mt-1">Hosted by {e.host}</p>
              <button className="mt-3 w-full py-2 rounded-lg border border-accent text-accent text-sm font-semibold hover:bg-accent/10">RSVP</button>
            </div>
          ))}
        </div>
      </Section>

      <Section icon={<FiAward className="text-accent" />} title="Learner spotlights">
        <div className="grid sm:grid-cols-2 gap-3">
          {SPOTLIGHTS.map((s) => (
            <div key={s.name} className="ln-card bg-white dark:bg-surface-dark flex items-center gap-3 p-4">
              <Avatar size="lg" ring />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold">{s.name}</p>
                  <Chip label={getTrack(s.track).label} color={getTrack(s.track).color} dot={false} />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

export default Communities
