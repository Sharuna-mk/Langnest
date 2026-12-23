import React, { createContext, useCallback, useEffect, useState, useSyncExternalStore } from 'react'

export const ThemeContextShare = createContext();

// Settings > Display. `mode` is what the user picked; `theme` is what's shown ('light' or 'dark').
const MODES = ['light', 'dark', 'system']
const TEXT_SIZES = ['small', 'default', 'large']
const DARK_QUERY = '(prefers-color-scheme: dark)'

const readStored = (key, allowed, fallback) => {
  try {
    const value = localStorage.getItem(key)
    return allowed.includes(value) ? value : fallback
  } catch {
    return fallback
  }
}

const store = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be off (private mode); the choice still applies until reload
  }
}

const watchScheme = (onChange) => {
  const media = window.matchMedia(DARK_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
const systemIsDark = () => window.matchMedia(DARK_QUERY).matches

function ThemeContext({children}) {
    const [mode, setModeState] = useState(() => readStored('theme', MODES, 'light'))
    const [textSize, setTextSizeState] = useState(() => readStored('textSize', TEXT_SIZES, 'default'))
    const prefersDark = useSyncExternalStore(watchScheme, systemIsDark, () => false)
    const theme = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode

    const setMode = useCallback((next) => {
      if (!MODES.includes(next)) return
      store('theme', next)
      setModeState(next)
    }, [])

    const setTextSize = useCallback((next) => {
      if (!TEXT_SIZES.includes(next)) return
      store('textSize', next)
      setTextSizeState(next)
    }, [])

    const toggleTheme = useCallback(() => {
      setMode(theme === 'dark' ? 'light' : 'dark')
    }, [setMode, theme])

    useEffect(()=>{
        document.documentElement.classList.toggle("dark",theme === "dark")
        document.documentElement.dataset.theme = theme
        document.documentElement.style.colorScheme = theme
    },[theme])

    useEffect(() => {
      document.documentElement.dataset.textSize = textSize
    }, [textSize])

  return (
    <ThemeContextShare.Provider  value={{ theme, toggleTheme, mode, setMode, textSize, setTextSize }}>
      {
        children
      }
    </ThemeContextShare.Provider>
  )
}

export default ThemeContext
