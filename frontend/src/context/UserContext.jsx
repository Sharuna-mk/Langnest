import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

// Single source of truth for auth token + the logged-in user, replacing the
// repeated `JSON.parse(sessionStorage.getItem("userDetails"))` scattered across
// components. Preserves the existing sessionStorage contract exactly.
export const UserContext = createContext(null)

const readUser = () => {
  try {
    const raw = sessionStorage.getItem('userDetails')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function UserProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('token') || '')
  const [user, setUser] = useState(readUser)
  const [preferredLanguage, setPreferredLanguageState] = useState(
    () => localStorage.getItem('preferredLanguage') || 'JavaScript'
  )

  // Keep context in sync if another tab/component writes sessionStorage.
  useEffect(() => {
    const sync = () => {
      setToken(sessionStorage.getItem('token') || '')
      setUser(readUser())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // Merge + persist updates to the user (e.g. after editing profile).
  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...patch }
      sessionStorage.setItem('userDetails', JSON.stringify(next))
      return next
    })
  }, [])

  const setPreferredLanguage = useCallback((lang) => {
    localStorage.setItem('preferredLanguage', lang)
    setPreferredLanguageState(lang)
  }, [])

  const reqHeader = token ? { Authorization: `Bearer ${token}` } : {}

  return (
    <UserContext.Provider value={{ token, setToken, user, setUser, updateUser, reqHeader, preferredLanguage, setPreferredLanguage }}>
      {children}
    </UserContext.Provider>
  )
}

// Convenience hook.
export const useUser = () => useContext(UserContext) || {
  token: '', user: null, updateUser: () => {}, reqHeader: {},
}

export default UserProvider
