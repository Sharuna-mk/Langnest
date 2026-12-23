import React from 'react'

// Just enough highlighting for the short code samples on the landing page
const TOKENS = [
  ['comment', /\/\/.*/],
  ['string', /"[^"]*"|'[^']*'/],
  ['keyword', /\b(?:const|let|for|in|if|is|def|return|None)\b/],
  ['name', /[\w-]+(?=\()|[\w-]+(?=: )|\.page\b/],
  ['number', /\b\d+(?:vh)?\b/],
]
const TOKEN_PATTERN = new RegExp(TOKENS.map(([, pattern]) => `(${pattern.source})`).join('|'), 'g')

// Turns a piece of code into text and colored spans
export const highlight = (code) => {
  const parts = []
  let end = 0
  for (const match of code.matchAll(TOKEN_PATTERN)) {
    parts.push(code.slice(end, match.index))
    const type = TOKENS[match.slice(1).findIndex(Boolean)][0]
    parts.push(<span key={match.index} className={`lp-code-${type}`}>{match[0]}</span>)
    end = match.index + match[0].length
  }
  parts.push(code.slice(end))
  return parts
}
