// Small helpers for the profile header

// A missing bio sometimes reaches the app as the text "undefined" or "null"
export const cleanBio = (bio) => {
  const text = String(bio ?? '').trim()
  return text === 'undefined' || text === 'null' ? '' : text
}

const NUMBER = new Intl.NumberFormat()

export const formatNumber = (value) => NUMBER.format(Number.isFinite(value) ? value : 0)

// "1 connection", "2 connections", "1,204 connections"
export const countLabel = (count, singular, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`

const MONTH_YEAR = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

// "March 2026", or '' when the date is missing or invalid
export const formatJoined = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : MONTH_YEAR.format(date)
}

export const initialOf = (name) => [...String(name || '?').trim()][0]?.toUpperCase() || '?'

// What the sign-in saved, used until the live data arrives
export const readSessionUser = () => {
  try {
    return JSON.parse(sessionStorage.getItem('userDetails') || '{}') || {}
  } catch {
    return {}
  }
}

// Copies text. Resolves to false when the browser blocks every way of copying.
export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {
      copied = false
    }
    document.body.removeChild(field)
    return copied
  }
}
