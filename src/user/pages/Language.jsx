import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IoLogoJavascript } from 'react-icons/io5'
import { FaJava, FaPython } from 'react-icons/fa6'
import { FiCheck, FiArrowRight, FiCamera, FiEdit3 } from 'react-icons/fi'
import { addLanguage } from '../../services/allAPI'

// Programming languages a member can follow. The value is what the feed route and the API use.
const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', hint: 'Web apps, browsers and servers', Icon: IoLogoJavascript, tone: 'text-yellow-300 bg-yellow-400/10' },
  { value: 'python', label: 'Python', hint: 'Scripting, data and backend', Icon: FaPython, tone: 'text-sky-400 bg-sky-400/10' },
  { value: 'java', label: 'Java', hint: 'Backend systems and Android', Icon: FaJava, tone: 'text-orange-400 bg-orange-400/10' },
]

// Values must match ONBOARDING_GOALS in the backend
const GOALS = [
  { value: 'learn-basics', label: 'Learn the basics' },
  { value: 'fix-bugs', label: 'Get unstuck on a bug' },
  { value: 'share-projects', label: 'Share my projects' },
  { value: 'study-buddy', label: 'Find a study buddy' },
  { value: 'interviews', label: 'Prepare for interviews' },
  { value: 'help-others', label: 'Help others' },
]

const STEP_COUNT = 3

function LanguageCard({ option, checked, onSelect }) {
  const Logo = option.Icon
  return (
    <label
      htmlFor={`lang-${option.value}`}
      className={`relative flex items-center gap-4 rounded-xl border-2 p-4 cursor-pointer select-none transition-all duration-200
        ${checked ? 'border-blue-500 bg-blue-500/10' : 'border-transparent bg-gray-700/40 hover:bg-gray-700'}
        has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-400`}
    >
      <span className={`grid place-items-center w-12 h-12 rounded-lg shrink-0 ${option.tone}`}>
        <Logo className="text-3xl" />
      </span>
      <span className="flex flex-col leading-tight min-w-0">
        <span className="text-white font-semibold">{option.label}</span>
        <small className="text-gray-400">{option.hint}</small>
      </span>
      <span className={`ml-auto grid place-items-center w-6 h-6 rounded-full shrink-0 border-2 transition-colors
        ${checked ? 'bg-blue-500 border-blue-500 text-white' : 'border-gray-500 text-transparent'}`}>
        <FiCheck className="text-sm" />
      </span>
      <input
        type="radio"
        name="language"
        id={`lang-${option.value}`}
        value={option.value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
    </label>
  )
}

function Language() {
  const [step, setStep] = useState(1)
  const [selected, setSelected] = useState('')
  const [goals, setGoals] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // someone who already chose a language goes straight to their feed
  useEffect(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('userDetails') || 'null')
      if (user?.selectedLanguage) navigate(`/user/${user.selectedLanguage}/feed`)
    } catch {
      // unreadable stored user: stay on this page
    }
  }, [navigate])

  const toggleGoal = (value) => setGoals((current) => (current.includes(value) ? current.filter((goal) => goal !== value) : [...current, value]))

  // the language and goals are saved together when step 2 ends
  const save = async (chosenGoals) => {
    const token = sessionStorage.getItem('token')
    if (saving) return
    if (!token) { setError('Your session has ended. Please log in again.'); return }
    setSaving(true)
    setError('')
    try {
      const response = await addLanguage({ selectedLanguage: selected, goals: chosenGoals }, { Authorization: `Bearer ${token}` })
      if (response?.response || (response?.status && response.status >= 400)) throw new Error('save failed')
      const stored = JSON.parse(sessionStorage.getItem('userDetails') || '{}')
      sessionStorage.setItem('userDetails', JSON.stringify({ ...stored, selectedLanguage: selected, goals: chosenGoals }))
      sessionStorage.setItem('selectedLanguage', selected)
      setStep(3)
    } catch {
      setError('We could not save your choice. Please try again.')
    }
    setSaving(false)
  }

  const chosen = LANGUAGES.find((option) => option.value === selected)

  const goNext = () => {
    if (step === 1 && selected) { setError(''); setStep(2) }
    else if (step === 2) save(goals)
    else if (step === 3) navigate(`/user/${selected}/feed`)
  }
  const skipGoals = () => save([])

  const nextDisabled = (step === 1 && !selected) || saving
  const nextLabel = saving
    ? 'Saving…'
    : step === 1 ? <>Continue <FiArrowRight /></>
      : step === 2 ? <>Continue <FiArrowRight /></> : 'Go to my feed'

  return (
    <div className="bg-[#010336] min-h-screen py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-[520px] p-6 sm:p-8 bg-gray-800 rounded-2xl shadow-[0px_0px_24px_rgba(0,0,0,0.35)] flex flex-col gap-6 text-white">
        <div className="flex items-center">
          <span className="font-bold text-lg">LangNest</span>
          <span className="ml-auto text-sm text-gray-400">Step {step} of {STEP_COUNT}</span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: STEP_COUNT }, (_, index) => (
            <span key={index} className={`flex-1 h-1.5 rounded-full ${index < step ? 'bg-blue-500' : 'bg-gray-600'}`} />
          ))}
        </div>

        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <h1 className="text-2xl font-bold">What do you want to learn?</h1>
              <p className="mt-2 text-gray-300">Pick a language and your feed fills with posts, projects and discussions about it.</p>
            </div>
            <div className="flex flex-col gap-3" role="radiogroup" aria-label="Programming language">
              {LANGUAGES.map((option) => (
                <LanguageCard
                  key={option.value}
                  option={option}
                  checked={selected === option.value}
                  onSelect={() => setSelected(option.value)}
                />
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div>
              <h1 className="text-2xl font-bold">What are you here for?</h1>
              <p className="mt-2 text-gray-300">Choose any that fit. It helps us suggest people and posts. You can skip this.</p>
            </div>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Your goals">
              {GOALS.map(({ value, label }) => {
                const on = goals.includes(value)
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleGoal(value)}
                    className={`min-h-11 px-4 rounded-full border-2 text-sm font-semibold transition-colors cursor-pointer
                      ${on ? 'border-blue-500 bg-blue-500/20' : 'border-transparent bg-gray-700 hover:bg-gray-600'}`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div>
              <h1 className="text-2xl font-bold">You&apos;re set. Say hello.</h1>
              <p className="mt-2 text-gray-300">Your {chosen?.label} feed is ready. Two small things help it feel alive.</p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button type="button" onClick={() => navigate('/user/editProfile')} className="flex items-center gap-3.5 bg-gray-700 hover:bg-gray-600 rounded-xl p-3.5 text-left cursor-pointer transition-colors">
                <span className="grid place-items-center w-10 h-10 rounded-full bg-blue-700"><FiCamera /></span>
                <span className="flex flex-col"><span className="font-semibold">Add a profile photo</span><small className="text-gray-400">People connect with faces</small></span>
                <span className="ml-auto text-sm font-semibold text-blue-300">2 min</span>
              </button>
              <button type="button" onClick={() => navigate(`/user/${selected}/create-post`)} className="flex items-center gap-3.5 bg-gray-700 hover:bg-gray-600 rounded-xl p-3.5 text-left cursor-pointer transition-colors">
                <span className="grid place-items-center w-10 h-10 rounded-full bg-emerald-700"><FiEdit3 /></span>
                <span className="flex flex-col"><span className="font-semibold">Make your first post</span><small className="text-gray-400">Ask a question or share a snippet</small></span>
                <span className="ml-auto text-sm font-semibold text-blue-300">1 min</span>
              </button>
            </div>
          </div>
        )}

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

        <div className="flex items-center gap-3">
          {step === 2 && (
            <button type="button" onClick={() => setStep(1)} disabled={saving} className="min-h-11 px-4 rounded-lg text-gray-300 font-semibold hover:text-white cursor-pointer">Back</button>
          )}
          {step === 2 && (
            <button type="button" onClick={skipGoals} disabled={saving} className="min-h-11 px-2 text-gray-400 font-semibold hover:text-white cursor-pointer">Skip</button>
          )}
          <button
            type="button"
            onClick={goNext}
            disabled={nextDisabled}
            className={`ml-auto min-h-12 px-6 rounded-lg text-white font-bold flex items-center gap-2 transition-colors
              ${nextDisabled ? 'bg-gray-600 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'}`}
          >
            {nextLabel}
          </button>
        </div>
        <p className="text-center text-xs text-gray-400">You can change all of this later in Settings.</p>
      </div>
    </div>
  )
}

export default Language
