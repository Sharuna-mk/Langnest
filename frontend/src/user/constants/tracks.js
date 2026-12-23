// Central metadata for every coding "track" (the app's notion of a "language").
// Used for feed chips, the feed switcher, track badges and Explore.
// Colors are coding-ecosystem brand-adjacent so each track is instantly recognizable.

export const TRACKS = {
  htmlcss:   { value: 'htmlcss',   label: 'HTML & CSS', short: 'HTML', color: '#e34f26', emoji: '🎨' },
  javascript:{ value: 'javascript',label: 'JavaScript', short: 'JS',   color: '#f7df1e', emoji: '🟨' },
  react:     { value: 'react',     label: 'React',      short: 'React',color: '#61dafb', emoji: '⚛️' },
  java:      { value: 'java',      label: 'Java',       short: 'Java', color: '#f89820', emoji: '☕' },
  python:    { value: 'python',    label: 'Python',     short: 'Py',   color: '#4b8bbe', emoji: '🐍' },
  'node.js': { value: 'node.js',   label: 'Node.js',    short: 'Node', color: '#3c873a', emoji: '🟢' },
  mern:      { value: 'MERN',      label: 'MERN',       short: 'MERN', color: '#7c83fd', emoji: '🧩' },
  global:    { value: 'global',    label: 'Global',     short: 'All',  color: '#66c2dd', emoji: '🌐' },
}

const FALLBACK = { value: 'global', label: 'Global', short: 'All', color: '#66c2dd', emoji: '🌐' }

export const getTrack = (value) =>
  (value && TRACKS[String(value).toLowerCase()]) || FALLBACK

// Order shown in the feed switcher. "For You" is a client-side curated view.
export const FEED_SWITCHER = [
  { value: 'global', label: 'For You', color: '#66c2dd' },
  ...['react', 'javascript', 'python', 'node.js', 'java', 'htmlcss', 'mern'].map((k) => ({
    value: TRACKS[k].value,
    label: TRACKS[k].label,
    color: TRACKS[k].color,
  })),
]

// Skill levels for posts/profiles. Posts may not carry one yet (no backend field);
// the UI renders a level chip only when present.
export const SKILL_LEVELS = [
  { value: 'beginner',     label: 'Beginner',     color: '#22c55e' },
  { value: 'intermediate', label: 'Intermediate', color: '#3b82f6' },
  { value: 'advanced',     label: 'Advanced',     color: '#a855f7' },
]

export const getLevel = (value) =>
  SKILL_LEVELS.find((l) => l.value === String(value).toLowerCase()) || null
