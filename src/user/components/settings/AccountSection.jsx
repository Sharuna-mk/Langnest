import React, { useState } from 'react'
import { toast } from 'sonner'
import { deleteAccountAPI } from '../../../services/allAPI'
import { Field } from './SettingsParts'
import { replyOf } from './settingsData'
import { useAuthHeader, useSessionCheck, useSignOut } from './useSettings'

// The Delete account row, opened
export function DeleteForm({ token, hasPassword }) {
  const [form, setForm] = useState({ confirm: '', password: '' })
  const [errors, setErrors] = useState({})
  const [pending, setPending] = useState(false)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const signOut = useSignOut()
  const ready = form.confirm.trim().toLowerCase() === 'delete' && (!hasPassword || form.password.length > 0)

  const edit = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!ready || pending) return
    setPending(true)
    const body = hasPassword ? form : { confirm: form.confirm }
    const response = await deleteAccountAPI(body, header)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200) {
      signOut('/')
      return
    }
    setPending(false)
    // The server calls the password field currentPassword
    const field = reply.field === 'currentPassword' ? 'password' : reply.field
    if (field) setErrors({ [field]: reply.message })
    else toast.error(reply.message || 'Could not delete the account. Try again.')
  }

  return (
    <form className="st-form" onSubmit={submit} noValidate>
      <p className="st-hint">
        This deletes your profile, posts, comments, likes, direct chats and your messages in groups. It can't be undone.
      </p>
      <Field id="st-delete-confirm" label={<>Type <b>delete</b> to confirm</>} error={errors.confirm}>
        <input
          id="st-delete-confirm"
          name="confirm"
          type="text"
          className="st-short"
          autoComplete="off"
          spellCheck={false}
          value={form.confirm}
          onChange={edit}
          readOnly={pending}
          aria-invalid={Boolean(errors.confirm)}
          aria-describedby={errors.confirm ? 'st-delete-confirm-error' : undefined}
        />
      </Field>
      {hasPassword && (
        <Field id="st-delete-password" label="Your password" error={errors.password}>
          <input
            id="st-delete-password"
            name="password"
            type="password"
            className="st-short"
            autoComplete="current-password"
            value={form.password}
            onChange={edit}
            readOnly={pending}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'st-delete-password-error' : undefined}
          />
        </Field>
      )}
      <button type="submit" className="st-btn st-danger st-fit" aria-disabled={!ready || pending}>
        {pending ? 'Deleting…' : 'Delete my account'}
      </button>
    </form>
  )
}
