import React, { useCallback, useContext, useState } from 'react'
import {
  FiArrowRight, FiBell, FiSlash, FiChevronDown, FiCode, FiCornerUpLeft, FiHeart, FiKey, FiLogOut,
  FiMonitor, FiMoon, FiSearch, FiStar, FiTrash2, FiType, FiUser
} from 'react-icons/fi'
import { Link, useSearchParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ThemeContextShare } from '../../context/ThemeContext'
import { getBlockedUsersAPI, getSecurityAPI, getSessionsAPI, logoutAPI, userAPI } from '../../services/allAPI'
import { DeleteForm } from './settings/AccountSection'
import { BlockedList } from './settings/BlockedSection'
import { TextSizePanel, ThemePanel } from './settings/DisplaySection'
import LanguageSection from './settings/LanguageSection'
import ProfileSection from './settings/ProfileSection'
import { PasswordForm, SessionList } from './settings/SecuritySection'
import { PanelState } from './settings/SettingsParts'
import { BIO_MAX, cleanText, formatDate, labelOf, languageName, saveUserDetails, SIZES, THEMES } from './settings/settingsData'
import { useAuthHeader, useLoad, useNotificationPrefs, useSignOut } from './settings/useSettings'
import './settings/settings.css'

// The signed-in user, or null when the account no longer exists
const pickUser = (data) => (data && data._id ? data : null)
const pickSessions = (data) => data?.sessions || []
// Older links named sections; open the matching row
const ALIASES = { display: 'theme', security: 'password', account: 'delete' }

const NOTIFICATIONS = [
  { key: 'notifyComments', Icon: FiBell, label: 'Comments on my posts', sub: 'When someone comments on something you wrote', keys: 'comments' },
  { key: 'notifyReplies', Icon: FiCornerUpLeft, label: 'Replies to my comments', sub: 'When someone answers you with @username', keys: 'replies mentions' },
  { key: 'notifyLikes', Icon: FiHeart, label: 'Likes', sub: 'When someone likes one of your posts', keys: 'likes' }
]

// One row: opens in place, flips a switch, runs an action, links, or just shows a value
function SettingsRow({ row, isOpen, onToggle, hidden }) {
  const { id, kind, Icon, label, sub } = row
  const content = (
    <>
      <span className="st-icon" aria-hidden="true"><Icon /></span>
      <span className="st-text">
        <b>{label}</b>
        <span>{sub}</span>
      </span>
    </>
  )

  return (
    <li hidden={hidden} className={row.danger ? 'st-danger-row' : undefined}>
      {kind === 'expand' && (
        <button
          type="button"
          className="st-row"
          id={`st-row-${id}`}
          aria-expanded={isOpen}
          aria-controls={isOpen ? `st-open-${id}` : undefined}
          onClick={() => onToggle(id)}
        >
          {content}
          <FiChevronDown className="st-chevron" aria-hidden="true" />
        </button>
      )}
      {kind === 'switch' && (
        <button
          type="button"
          role="switch"
          className="st-row"
          aria-checked={row.checked}
          aria-disabled={row.busy || undefined}
          onClick={() => { if (!row.busy) row.onToggle() }}
        >
          {content}
          <span className="st-switch" aria-hidden="true"><span /></span>
        </button>
      )}
      {kind === 'action' && (
        <button type="button" className="st-row" aria-disabled={row.busy || undefined} onClick={row.onAction}>
          {content}
        </button>
      )}
      {kind === 'link' && (
        <Link className="st-row" to={row.to}>
          {content}
          <FiArrowRight className="st-chevron" aria-hidden="true" />
        </Link>
      )}
      {kind === 'static' && (
        <div className="st-row">
          {content}
          {row.tag && <span className="st-tag">{row.tag}</span>}
        </div>
      )}
      {kind === 'expand' && (isOpen || row.keepMounted) && (
        <div id={`st-open-${id}`} className="st-open" role="region" aria-labelledby={`st-row-${id}`} hidden={!isOpen}>
          {row.panel}
        </div>
      )}
    </li>
  )
}

function Settings() {
  const { theme, mode, textSize } = useContext(ThemeContextShare)
  const [params, setParams] = useSearchParams()
  const [token, setToken] = useState(() => sessionStorage.getItem('token') || '')
  const [query, setQuery] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const account = useLoad(userAPI, token, pickUser)
  const security = useLoad(getSecurityAPI, token)
  const sessions = useLoad(getSessionsAPI, token, pickSessions)
  const blocked = useLoad(getBlockedUsersAPI, token, (data) => (Array.isArray(data) ? data : []))
  const header = useAuthHeader(token)
  const signOut = useSignOut()
  const { setData } = account

  // Keeps this page and the stored user in step after a save
  const onSaved = useCallback((patch) => {
    setData((current) => ({ ...current, ...patch }))
    saveUserDetails(patch)
  }, [setData])
  const notify = useNotificationPrefs(token, onSaved)

  // The open row lives in ?section= so it survives a reload and can be linked to
  const asked = params.get('section') || ''
  const open = ALIASES[asked] || asked
  const toggle = (id) => setParams(open === id ? {} : { section: id }, { replace: true })

  // Other devices were signed out; a token from before sessions existed comes back replaced
  const passwordChanged = (newToken) => {
    if (newToken) {
      sessionStorage.setItem('token', newToken)
      setToken(newToken)
      return
    }
    security.setData((current) => ({ ...current, hasPassword: true, passwordChangedAt: new Date().toISOString() }))
    sessions.setData((list) => (list || []).filter((session) => session.current))
  }

  const logOut = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    // Ends this device's session on the server; signing out here happens either way
    await logoutAPI(header)
    signOut('/')
  }

  const user = account.status === 'ready' ? account.data : null
  const page = (children) => (
    <div className="w-full min-w-0 px-4 pb-24 sm:pb-10">
      <div className="st">
        <header className="st-head"><h1>Settings</h1></header>
        {children}
      </div>
      <Toaster position="top-center" richColors theme={theme} />
    </div>
  )

  if (!user) {
    return page(
      <div className="st-summary">
        <PanelState
          status={account.status === 'ready' ? 'error' : account.status}
          message={account.status === 'ready' ? 'Could not find your account.' : account.message}
          onRetry={account.retry}
        />
      </div>
    )
  }

  const name = cleanText(user.username)
  const bio = cleanText(user.bio)
  const language = languageName(user.selectedLanguage)
  const sec = security.status === 'ready' ? security.data : null
  const deviceCount = sessions.status === 'ready' ? sessions.data.length : null
  const whenReady = (load, render) => (load.status === 'ready'
    ? render(load.data)
    : <PanelState status={load.status} message={load.message} onRetry={load.retry} />)

  const groups = [
    {
      title: 'Profile',
      rows: [
        {
          id: 'profile', kind: 'expand', Icon: FiUser, label: 'Edit profile', keepMounted: true,
          sub: `${name} · ${bio.length}/${BIO_MAX} bio`, keys: 'name username email bio photo picture avatar',
          panel: <ProfileSection key={user._id} token={token} user={user} onSaved={onSaved} />
        },
        {
          id: 'language', kind: 'expand', Icon: FiCode, label: 'Language',
          sub: language || 'Pick a language', keys: 'learning javascript python java track feed daily bug',
          panel: <LanguageSection token={token} user={user} onSaved={onSaved} />
        }
      ]
    },
    {
      title: 'Appearance',
      rows: [
        {
          id: 'theme', kind: 'expand', Icon: FiMoon, label: 'Theme',
          sub: mode === 'system' ? `System · ${theme === 'dark' ? 'dark' : 'light'} now` : labelOf(THEMES, mode),
          keys: 'dark light mode display system colour color', panel: <ThemePanel />
        },
        {
          id: 'textsize', kind: 'expand', Icon: FiType, label: 'Text size',
          sub: labelOf(SIZES, textSize), keys: 'font size display bigger smaller', panel: <TextSizePanel />
        }
      ]
    },
    {
      title: 'Notifications',
      rows: NOTIFICATIONS.map((item) => {
        const on = user[item.key] !== false
        return {
          id: item.key, kind: 'switch', Icon: item.Icon, label: item.label, sub: item.sub,
          keys: `notifications alerts ${item.keys}`, checked: on, busy: notify.pending[item.key],
          onToggle: () => notify.toggle(item.key, !on)
        }
      })
    },
    {
      title: 'Security',
      rows: [
        {
          id: 'password', kind: 'expand', Icon: FiKey,
          label: sec && !sec.hasPassword ? 'Set a password' : 'Change password',
          sub: !sec ? 'Use a strong, unique password'
            : !sec.hasPassword ? 'You sign in with Google'
              : sec.passwordChangedAt ? `Last changed ${formatDate(sec.passwordChangedAt)}` : 'Use a strong, unique password',
          keys: 'password security',
          panel: whenReady(security, (data) => <PasswordForm token={token} security={data} email={user.email} onChanged={passwordChanged} />)
        },
        {
          id: 'devices', kind: 'expand', Icon: FiMonitor, label: 'Signed-in devices',
          sub: deviceCount === null ? 'Where your account is signed in'
            : deviceCount <= 1 ? 'Only this device' : `${deviceCount} devices`,
          keys: 'sessions devices login sign out history security',
          panel: whenReady(sessions, (list) => <SessionList token={token} sessions={list} onEnded={sessions.setData} />)
        },
        {
          id: 'blocked', kind: 'expand', Icon: FiSlash, label: 'Blocked users',
          sub: blocked.status !== 'ready' ? 'People you blocked in messages'
            : blocked.data.length === 0 ? 'No one blocked' : `${blocked.data.length} blocked`,
          keys: 'block blocked unblock messages privacy',
          panel: whenReady(blocked, (list) => <BlockedList token={token} users={list} onChanged={blocked.setData} />)
        }
      ]
    },
    {
      title: 'Plan',
      rows: [user.isPremium
        ? {
            id: 'plan', kind: 'static', Icon: FiStar, label: 'Pro', tag: 'Active',
            sub: user.premiumSince ? `Since ${formatDate(user.premiumSince)}` : 'Thanks for supporting LangNest',
            keys: 'plan billing premium pro subscription'
          }
        : {
            id: 'plan', kind: 'link', to: '/user/premium', Icon: FiStar, label: 'Upgrade to Pro',
            sub: "You're on Free. Pro adds a badge and up to 20 images in a post",
            keys: 'plan billing premium pro free upgrade subscription'
          }]
    },
    {
      title: 'Account',
      rows: [
        {
          id: 'logout', kind: 'action', Icon: FiLogOut, label: loggingOut ? 'Logging out…' : 'Log out',
          sub: 'End your session on this browser', keys: 'sign out logout', busy: loggingOut, onAction: logOut
        },
        {
          id: 'delete', kind: 'expand', Icon: FiTrash2, danger: true, label: 'Delete account',
          sub: 'Remove your account for good', keys: 'delete remove close account',
          panel: whenReady(security, (data) => <DeleteForm token={token} hasPassword={data.hasPassword} />)
        }
      ]
    }
  ]

  const needle = query.trim().toLowerCase()
  const matches = (group, row) => !needle || `${row.label} ${row.sub} ${row.keys} ${group.title}`.toLowerCase().includes(needle)
  const anyMatch = groups.some((group) => group.rows.some((row) => matches(group, row)))

  return page(
    <>
      <div className="st-summary">
        {user.profile
          ? <img className="st-avatar" src={user.profile} alt="" />
          : <span className="st-avatar" aria-hidden="true">{(name || '?').charAt(0).toUpperCase()}</span>}
        <span className="st-text">
          <b>{name}</b>
          <span>{bio || 'No bio yet'}</span>
        </span>
        {language && <span className="st-lang">{language}</span>}
      </div>

      <label className="st-search">
        <FiSearch aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Escape') setQuery('') }}
          placeholder="Search settings, like “password” or “dark”"
          aria-label="Search settings"
        />
      </label>

      {!anyMatch && <p className="st-empty" role="status">No settings match “{query.trim()}”.</p>}

      {groups.map((group) => {
        const shown = group.rows.filter((row) => matches(group, row)).length
        const titleId = `st-group-${group.title.toLowerCase()}`
        return (
          <section key={group.title} className="st-group" aria-labelledby={titleId} hidden={!shown}>
            <h2 id={titleId}>{group.title}</h2>
            <ul className="st-card">
              {group.rows.map((row) => (
                <SettingsRow
                  key={row.id}
                  row={row}
                  isOpen={open === row.id}
                  onToggle={toggle}
                  hidden={!matches(group, row)}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

export default Settings
