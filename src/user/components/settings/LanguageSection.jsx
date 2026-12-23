import React, { useState } from 'react'
import { toast } from 'sonner'
import { addLanguage } from '../../../services/allAPI'
import { Choices } from './SettingsParts'
import { LANGUAGES, languageName, replyOf } from './settingsData'
import { useAuthHeader, useSessionCheck } from './useSettings'

const OPTIONS = LANGUAGES.map((language) => ({ value: language.value, label: language.name }))

// The Language row, opened: pick a language, then save it
function LanguageSection({ token, user, onSaved }) {
  const saved = user.selectedLanguage || ''
  const [choice, setChoice] = useState(saved)
  const [pending, setPending] = useState(false)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const offered = LANGUAGES.some((language) => language.value === saved)
  const changed = Boolean(choice) && choice !== saved

  const save = async () => {
    if (!changed || pending) return
    setPending(true)
    const response = await addLanguage({ selectedLanguage: choice }, header)
    setPending(false)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200) {
      sessionStorage.setItem('selectedLanguage', choice)
      onSaved({ selectedLanguage: choice })
      toast.success(`Language changed to ${languageName(choice)}`)
    } else {
      toast.error(reply.message || 'Could not change the language. Try again.')
    }
  }

  return (
    <>
      {!offered && (
        <p className="st-notice" role="note">Your current track isn't offered any more. Pick a language to continue.</p>
      )}
      <Choices name="st-language" label="Language" options={OPTIONS} value={choice} onChange={setChoice} busy={pending} />
      {offered && (
        <p className="st-hint">
          Your feed, daily bug and suggestions follow {languageName(saved)}. If you change it, today's daily bug
          stays the same and the new language starts tomorrow.
        </p>
      )}
      <div className="st-actions">
        {changed && (
          <button type="button" className="st-btn st-ghost" aria-disabled={pending} onClick={() => { if (!pending) setChoice(saved) }}>
            Cancel
          </button>
        )}
        <button type="button" className="st-btn" aria-disabled={!changed || pending} onClick={save}>
          {pending ? 'Saving…' : 'Save language'}
        </button>
      </div>
    </>
  )
}

export default LanguageSection
