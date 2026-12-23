import React from 'react'

// Three tilted code editor panes drawn behind the language cards.
// The pattern comes from a fixed seed, so it looks the same on every visit.
const TINTS = ['#66c2dd', '#5e5dcd', '#8e95c9']

const buildPanes = () => {
  let seed = 7
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const buildPane = (x, y, width, rows) => {
    const bars = []
    let indent = 0
    for (let row = 0; row < rows; row++) {
      if (random() < 0.14) continue
      indent = Math.max(0, Math.min(3, indent + Math.round(random() * 2 - 1)))
      let left = 30 + indent * 28
      const count = 1 + Math.floor(random() * 4)
      for (let i = 0; i < count; i++) {
        const length = 34 + random() * 110
        if (left + length > width - 26) break
        bars.push({ x: left.toFixed(), y: 72 + row * 34, width: length.toFixed(), fill: TINTS[Math.floor(random() * 3)] })
        left += length + 12
      }
    }
    return { x, y, width, height: rows * 34 + 76, bars }
  }
  return [buildPane(-60, 60, 560, 24), buildPane(540, -70, 520, 27), buildPane(1100, 110, 540, 23)]
}

const panes = buildPanes()

function CodeBackdrop() {
  return (
    <div className="lp-back" aria-hidden="true">
      <div className="lp-scene">
        <svg viewBox="0 0 1500 900">
          <g transform="rotate(-9 750 450)">
            {panes.map((pane) => (
              <g key={pane.x} transform={`translate(${pane.x} ${pane.y})`}>
                <rect width={pane.width} height={pane.height} rx="18" style={{ fill: 'var(--pane)', stroke: 'var(--line)' }} />
                <path d={`M0 46h${pane.width}`} style={{ stroke: 'var(--line)' }} />
                {[26, 46, 66].map((cx) => (
                  <circle key={cx} cx={cx} cy="23" r="5.5" style={{ fill: 'var(--line)' }} />
                ))}
                {pane.bars.map((bar) => (
                  <rect key={`${bar.x}-${bar.y}`} {...bar} height="11" rx="5.5" opacity=".26" />
                ))}
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}

export default CodeBackdrop
