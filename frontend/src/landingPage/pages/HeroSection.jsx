import React, { useState } from 'react'
import '../landing.css'
import Header from '../components/Header'
import RobotHero from '../components/RobotHero'
import Features from '../components/Features'
import CodeBackdrop from '../components/CodeBackdrop'
import Language from '../components/Language'
import BugGame from '../components/BugGame'
import Banner from '../components/Banner'
import Footer from '../components/Footer'
import CursorGlow from '../components/CursorGlow'

// The landing page keeps its own theme, separate from the one used after login.
const THEME_KEY = 'landing-theme'

const readTheme = () => {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

// Smooth scroll to a section, and move keyboard focus there too
const goTo = (e, id) => {
  e.preventDefault()
  const target = document.getElementById(id)
  if (!target) return
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  target.focus({ preventScroll: true })
  if (id === 'top') window.scrollTo({ top: 0, behavior })
  else target.scrollIntoView({ behavior })
}

function HeroSection() {
  const [theme, setTheme] = useState(readTheme)

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // storage can be blocked; the switch still works for this visit
    }
  }

  return (
    <div className="lp" data-theme={theme}>
      <CursorGlow />
      <a className="lp-skip" href="#features" onClick={(e) => goTo(e, 'features')}>Skip to content</a>
      <Header theme={theme} onToggleTheme={toggleTheme} onGoTo={goTo} />
      <main id="top" tabIndex={-1}>
        <RobotHero />
        <Features />
        <section className="lp-stacks">
          <CodeBackdrop />
          <Language />
        </section>
        <BugGame />
        <Banner />
      </main>
      <Footer onGoTo={goTo} />
    </div>
  )
}

export default HeroSection
