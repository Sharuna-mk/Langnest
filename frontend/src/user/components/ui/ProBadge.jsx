import React from 'react'

const SIZES = {
  sm: 'px-1.5 text-[10px] rounded-[5px]',
  lg: 'px-2 py-px text-xs rounded-md',
}

// Gold "PRO" label shown next to a premium member's name
function ProBadge({ size = 'sm', className = '' }) {
  return (
    <span className={`inline-flex shrink-0 items-center align-middle ${className}`} title="Premium member">
      <span
        aria-hidden="true"
        className={`${SIZES[size] || SIZES.sm} bg-linear-to-br from-[#f7d774] to-[#d49a12] font-bold leading-normal tracking-[.07em] text-[#1a1200]`}
      >
        PRO
      </span>
      <span className="sr-only">Premium member</span>
    </span>
  )
}

export default ProBadge
