import React from 'react'
import useReveal from '../hooks/useReveal'


function Reveal({ as: Tag = 'div', variant = '', delay = 0, className = '', children, ...rest }) {
  const { ref, inView } = useReveal()
  const variantClass = variant ? `reveal-${variant}` : ''

  return (
    <Tag
      ref={ref}
      className={`reveal ${variantClass} ${inView ? 'in' : ''} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export default Reveal
