import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../../assets/landing/logo.png'

function Header({ theme, onToggleTheme, onGoTo }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuButton = useRef(null)

  // show a line under the header once the page has moved
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Escape closes the mobile menu
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const isDark = theme === 'dark'
  const themeLabel = isDark ? 'Switch to light version' : 'Switch to dark version'

  return (
    <header className={`lp-header ${scrolled ? 'is-down' : ''}`}>
      <div className="lp-head">
        <a className="lp-logo" href="#top" onClick={(e) => onGoTo(e, 'top')}>
          <img src={logo} alt="" />
          LangNest
        </a>

        <nav
          id="lp-nav"
          className={`lp-nav ${menuOpen ? 'is-open' : ''}`}
          aria-label="Main"
          onClick={() => setMenuOpen(false)}
        >
          <a className="lp-link" href="#top" onClick={(e) => onGoTo(e, 'top')}>Home</a>
          <a className="lp-link" href="#features" onClick={(e) => onGoTo(e, 'features')}>Features</a>
          <Link className="lp-link" to="/login">Log In</Link>
          <Link className="lp-pill" to="/register">Sign Up</Link>
        </nav>

        <button type="button" className="lp-icon lp-theme" onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}>
          {isDark ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          ref={menuButton}
          className="lp-icon lp-menu"
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="lp-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 7h18M3 12h18M3 17h18" />
          </svg>
        </button>
      </div>
    </header>
  )
}

export default Header
