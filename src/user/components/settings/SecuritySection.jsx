import React, { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { changePasswordAPI, endOtherSessionsAPI, endSessionAPI, forgotPasswordAPI } from '../../../services/allAPI'
import { Field } from './SettingsParts'
import { lastActive, PASSWORD_RULES, passwordChecks, passwordIsValid, replyOf } from './settingsData'
import { useAuthHeader, useSessionCheck } from './useSettings'

const EMPTY_FORM = { currentPassword: '', newPassword: '' }
const RESET_COOLDOWN_SECONDS = 60

// "alice@gmail.com" -> "a***@gmail.com"
const maskEmail = (email) => {
  const [name = '', domain = ''] = String(email).split('@')
  return `${name.slice(0, 1)}***@${domain}`
}

// The Change password row, opened
export function PasswordForm({ token, security, email, onChanged }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [sendingReset, setSendingReset] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [errors, setErrors] = useState({})
  const [pending, setPending] = useState(false)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const { hasPassword } = security

  // After a link is sent, wait a minute before another can be requested
  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // Sends the reset link to the account's own email, so nothing needs typing
  const sendResetLink = async () => {
    if (!email || sendingReset || cooldown > 0) return
    setSendingReset(true)
    const response = await forgotPasswordAPI({ email })
    setSendingReset(false)
    const reply = replyOf(response)
    if (reply.status === 200) {
      setCooldown(RESET_COOLDOWN_SECONDS)
      toast.success(`We sent a reset link to ${maskEmail(email)}`)
    } else if (reply.status === 429) {
      toast.error('Too many requests. Try again later.')
    } else {
      toast.error('Could not send the reset link. Try again.')
    }
  }

  const checks = passwordChecks(form.newPassword)
  const ready = passwordIsValid(form.newPassword) && (!hasPassword || form.currentPassword.length > 0)

  const edit = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!ready || pending) return
    setPending(true)
    const body = hasPassword ? form : { newPassword: form.newPassword }
    const response = await changePasswordAPI(body, header)
    setPending(false)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200) {
      setForm(EMPTY_FORM)
      setErrors({})
      const others = reply.data?.endedSessions || 0
      toast.success(hasPassword ? 'Password updated' : 'Password set', {
        description: others ? `Signed out of ${others} other ${others === 1 ? 'device' : 'devices'}.` : undefined
      })
      onChanged(reply.data?.token)
    } else if (reply.field) {
      setErrors({ [reply.field]: reply.message })
    } else {
      toast.error(reply.message || 'Could not update the password. Try again.')
    }
  }

  return (
    <form className="st-form" onSubmit={submit} noValidate>
      {!hasPassword && <p className="st-hint">You sign in with Google. Set a password to sign in with your email too.</p>}
      {hasPassword && (
        <Field id="st-current-password" label="Current password" error={errors.currentPassword}>
          <input
            id="st-current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={edit}
            readOnly={pending}
            aria-invalid={Boolean(errors.currentPassword)}
            aria-describedby={errors.currentPassword ? 'st-current-password-error' : undefined}
          />
        </Field>
      )}
      {hasPassword && email && (
        <button
          type="button"
          className="st-btn st-ghost st-small st-fit"
          onClick={sendResetLink}
          aria-disabled={sendingReset || cooldown > 0}
        >
          {sendingReset ? 'Sending…' : cooldown > 0 ? `Link sent. Send again in ${cooldown}s` : 'Forgot your current password?'}
        </button>
      )}
      <Field id="st-new-password" label="New password" error={errors.newPassword}>
        <input
          id="st-new-password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          maxLength={128}
          value={form.newPassword}
          onChange={edit}
          readOnly={pending}
          aria-invalid={Boolean(errors.newPassword)}
          aria-describedby={errors.newPassword ? 'st-new-password-error' : 'st-password-rules'}
        />
      </Field>
      <ul className="st-rules" id="st-password-rules" aria-label="Password rules">
        {PASSWORD_RULES.map((rule, index) => (
          <li key={rule} data-ok={checks[index]}>
            <span aria-hidden="true">{checks[index] ? '✓' : '○'}</span>
            {rule}
            <span className="st-visually-hidden">{checks[index] ? ' (done)' : ' (not yet)'}</span>
          </li>
        ))}
      </ul>
      <button type="submit" className="st-btn st-fit" aria-disabled={!ready || pending}>
        {pending ? 'Saving…' : hasPassword ? 'Update password' : 'Set password'}
      </button>
    </form>
  )
}

// The Signed-in devices row, opened
export function SessionList({ token, sessions, onEnded }) {
  const [pending, setPending] = useState(null)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()
  const others = sessions.filter((session) => !session.current)
  const listRef = useRef(null)

  // The row (or button) being removed may hold focus: move it to the list
  const finish = (done) => {
    listRef.current?.focus()
    done()
  }

  const run = async (id, request, done) => {
    if (pending) return
    setPending(id)
    const response = await request()
    setPending(null)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200) {
      finish(done)
      toast.success(reply.message)
    } else if (reply.status === 404) {
      // Already ended somewhere else
      finish(done)
    } else {
      toast.error(reply.message || 'Could not sign that device out. Try again.')
    }
  }

  const endOne = (session) => run(session._id, () => endSessionAPI(session._id, header), () => onEnded((list) => list.filter((item) => item._id !== session._id)))
  const endOthers = () => run('others', () => endOtherSessionsAPI(header), () => onEnded((list) => list.filter((item) => item.current)))

  if (sessions.length === 0) {
    return <p className="st-hint">This device signed in before device tracking started, so it isn't listed. It will be after you sign in again.</p>
  }

  return (
    <>
      <ul className="st-devices" ref={listRef} tabIndex={-1} aria-label="Signed-in devices">
        {sessions.map((session) => (
          <li key={session._id}>
            <span className="st-device">
              <b>
                {session.device}
                {session.current && <span className="st-tag">This device</span>}
              </b>
              <span>{session.current ? 'Active now' : lastActive(session.lastSeenAt)}</span>
            </span>
            {!session.current && (
              <button
                type="button"
                className="st-btn st-ghost st-small"
                onClick={() => endOne(session)}
                aria-disabled={Boolean(pending)}
                aria-label={`Sign out ${session.device}`}
              >
                {pending === session._id ? 'Signing out…' : 'Sign out'}
              </button>
            )}
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <button type="button" className="st-btn st-ghost st-fit" onClick={endOthers} aria-disabled={Boolean(pending)}>
          {pending === 'others' ? 'Signing out…' : 'Sign out of all other devices'}
        </button>
      )}
    </>
  )
}
