import React, { useEffect, useRef, useState } from 'react'
import { FiCamera } from 'react-icons/fi'
import { toast } from 'sonner'
import { userUpdateAPI } from '../../../services/allAPI'
import { Field } from './SettingsParts'
import { BIO_MAX, cleanText, PHOTO_MAX_BYTES, PHOTO_TYPES, profileErrors, replyOf } from './settingsData'
import { useAuthHeader, useSessionCheck } from './useSettings'

const savedOf = (user) => ({ username: cleanText(user.username), email: cleanText(user.email), bio: cleanText(user.bio) })

function ProfileSection({ token, user, onSaved }) {
  const saved = savedOf(user)
  const [draft, setDraft] = useState(saved)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState('')
  const [uploading, setUploading] = useState(false)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const previewRef = useRef('')
  const barRef = useRef(null)
  const firstFieldRef = useRef(null)

  // The save bar is about to go away: if it holds focus, move it back to the form
  const leaveBar = () => {
    if (barRef.current?.contains(document.activeElement)) firstFieldRef.current?.focus()
  }

  const dirty = ['username', 'email', 'bio'].some((key) => draft[key].trim() !== saved[key])

  // Leaving the page with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
  }, [])

  const edit = (key) => (event) => {
    setDraft({ ...draft, [key]: event.target.value })
    if (errors[key]) setErrors({ ...errors, [key]: '' })
  }

  const save = async () => {
    if (saving) return
    const found = profileErrors(draft, saved)
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setSaving(true)
    const response = await userUpdateAPI(
      { username: draft.username.trim(), email: draft.email.trim(), bio: draft.bio.trim() },
      header
    )
    setSaving(false)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200 && reply.data?.user) {
      leaveBar()
      onSaved(reply.data.user)
      setDraft(savedOf(reply.data.user))
      toast.success('Profile saved')
    } else if (reply.field) {
      setErrors({ [reply.field]: reply.message })
    } else {
      toast.error(reply.message || 'Could not save your profile. Try again.')
    }
  }

  const discard = () => {
    if (saving) return
    leaveBar()
    setDraft(saved)
    setErrors({})
  }

  const changePhoto = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploading) return
    if (!PHOTO_TYPES.includes(file.type)) return toast.error('Use a JPG, PNG or WebP image.')
    if (file.size > PHOTO_MAX_BYTES) return toast.error('The photo must be 2 MB or smaller.')

    const url = URL.createObjectURL(file)
    if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    previewRef.current = url
    setPreview(url)
    setUploading(true)

    const body = new FormData()
    body.append('profile', file)
    const response = await userUpdateAPI(body, header)
    setUploading(false)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    URL.revokeObjectURL(url)
    previewRef.current = ''
    setPreview('')
    if (reply.status === 200 && reply.data?.user) {
      onSaved({ profile: reply.data.user.profile })
      toast.success('Photo updated')
    } else {
      toast.error(reply.message || 'Could not upload the photo. Try again.')
    }
  }

  const photo = preview || user.profile
  const initial = (saved.username || '?').charAt(0).toUpperCase()
  const fieldProps = (key) => ({
    id: `st-${key}`,
    value: draft[key],
    onChange: edit(key),
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `st-${key}-error` : undefined
  })

  return (
    <>
      <div className="st-profile">
        <div className="st-photo-row">
          <label className="st-photo" title="Change photo" aria-busy={uploading}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="st-visually-hidden"
              aria-label="Change profile photo"
              onChange={changePhoto}
            />
            {photo
              ? <img src={photo} alt="" />
              : <span className="st-initial" aria-hidden="true">{initial}</span>}
            <span className="st-camera" aria-hidden="true"><FiCamera /></span>
          </label>
          <div className="st-row-text">
            <b>Profile photo</b>
            <span>{uploading ? 'Uploading…' : 'Click the photo to change it. JPG, PNG or WebP.'}</span>
          </div>
        </div>

        <div className="st-two">
          <Field id="st-username" label="Username" error={errors.username}>
            <input {...fieldProps('username')} ref={firstFieldRef} maxLength={30} autoComplete="username" />
          </Field>
          <Field id="st-email" label="Email" error={errors.email}>
            <input {...fieldProps('email')} type="email" maxLength={254} autoComplete="email" />
          </Field>
        </div>

        <Field
          id="st-bio"
          label={<span className="st-label-row">Bio <span className="st-count">{draft.bio.trim().length} / {BIO_MAX}</span></span>}
          error={errors.bio}
        >
          <textarea {...fieldProps('bio')} rows={3} maxLength={BIO_MAX + 40} />
        </Field>
      </div>

      {dirty && (
        <div className="st-savebar" role="region" aria-label="Unsaved changes" ref={barRef}>
          <p>You have unsaved changes</p>
          <div>
            <button type="button" className="st-btn st-ghost" aria-disabled={saving} onClick={discard}>Discard</button>
            <button type="button" className="st-btn" aria-disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
      )}
    </>
  )
}

export default ProfileSection
