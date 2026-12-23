import React, { useContext } from 'react'
import { ThemeContextShare } from '../../../context/ThemeContext'
import { Choices } from './SettingsParts'
import { SIZES, THEMES } from './settingsData'

// The Theme row, opened
export function ThemePanel() {
  const { mode, setMode } = useContext(ThemeContextShare)
  return <Choices name="st-theme" label="Theme" options={THEMES} value={mode} onChange={setMode} />
}

// The Text size row, opened
export function TextSizePanel() {
  const { textSize, setTextSize } = useContext(ThemeContextShare)
  return (
    <>
      <Choices name="st-size" label="Text size" options={SIZES} value={textSize} onChange={setTextSize} />
      <p className="st-preview">Posts and comments will look like this.</p>
    </>
  )
}
