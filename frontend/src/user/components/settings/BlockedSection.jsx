import React, { useState } from 'react'
import { toast } from 'sonner'
import userImg from '../../../assets/user.webp'
import { unblockUserAPI } from '../../../services/allAPI'
import { replyOf } from './settingsData'
import { useAuthHeader, useSessionCheck } from './useSettings'

// People I blocked, with a way to unblock them
export function BlockedList({ token, users, onChanged }) {
  const [pending, setPending] = useState(null)
  const header = useAuthHeader(token)
  const sessionEnded = useSessionCheck()

  const unblock = async (user) => {
    if (pending) return
    setPending(user._id)
    const response = await unblockUserAPI(user._id, header)
    setPending(null)
    if (sessionEnded(response)) return
    const reply = replyOf(response)
    if (reply.status === 200) {
      onChanged((list) => list.filter((item) => item._id !== user._id))
      toast.success(`Unblocked ${user.username}`)
    } else {
      toast.error(reply.message || 'Could not unblock. Try again.')
    }
  }

  if (users.length === 0) return <p className="st-hint">You haven't blocked anyone.</p>

  return (
    <ul className="st-devices" aria-label="Blocked users">
      {users.map((user) => (
        <li key={user._id}>
          <span className="st-device" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={user.profile || userImg} alt="" width="32" height="32" style={{ borderRadius: '50%', objectFit: 'cover' }} />
            <b>{user.username}</b>
          </span>
          <button
            type="button"
            className="st-btn st-ghost st-small"
            onClick={() => unblock(user)}
            aria-disabled={Boolean(pending)}
            aria-label={`Unblock ${user.username}`}
          >
            {pending === user._id ? 'Unblocking…' : 'Unblock'}
          </button>
        </li>
      ))}
    </ul>
  )
}
