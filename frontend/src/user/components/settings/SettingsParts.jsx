import React from 'react'
import { FiCheck } from 'react-icons/fi'

// A checklist of options (a radio group): one per line, the chosen one ticked, arrow keys move between them
export function Choices({ name, label, options, value, onChange, busy }) {
  return (
    <div className="st-checklist" role="radiogroup" aria-label={label} aria-busy={busy || undefined}>
      {options.map((option) => {
        const checked = value === option.value
        return (
          <label key={option.value} className="st-option" data-checked={checked}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => onChange(option.value)}
              className="st-visually-hidden"
            />
            <span className="st-option-text">
              <b>{option.label}</b>
              {option.note && <span>{option.note}</span>}
            </span>
            <FiCheck className="st-tick" aria-hidden="true" />
          </label>
        )
      })}
    </div>
  )
}

// Loading and error states inside an open row
export function PanelState({ status, message, onRetry }) {
  if (status === 'loading') {
    return <p className="st-wait" role="status">Loading…</p>
  }
  return (
    <div className="st-state">
      <p className="st-error" role="alert">{message || 'Could not load this.'}</p>
      <button type="button" className="st-btn st-ghost st-small" onClick={onRetry}>Try again</button>
    </div>
  )
}

// A text, email or password field with its error (or hint) under it
export function Field({ id, label, error, hint, children }) {
  return (
    <div className="st-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="st-field-error">{error}</p> : hint && <p id={`${id}-hint`} className="st-hint">{hint}</p>}
    </div>
  )
}
