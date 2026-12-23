import React from 'react'

// Items without a page yet are plain text. Make one a link once its page exists.
const columns = [
  { title: 'Product', items: ['Features', 'Security', 'Integrations'] },
  { title: 'Developers', items: ['Docs', 'API', 'Changelog'] },
  { title: 'Support', items: ['Help Center', 'Contact', 'Feedback'] },
]

function Footer({ onGoTo }) {
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <div className="lp-cols">
          <div>
            <h2>Langnest</h2>
            <p>A collaborative developer platform that helps you to work together, learn together, and grow as a developer.</p>
          </div>
          {columns.map(({ title, items }) => (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>
                    {item === 'Features'
                      ? <a className="lp-foot-item" href="#features" onClick={(e) => onGoTo(e, 'features')}>{item}</a>
                      : <span className="lp-foot-item">{item}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="lp-legal">
          <p>© 2025 Langnest. All rights reserved.</p>
          <div>
            <span className="lp-foot-item">Privacy Policy</span>
            <span className="lp-foot-item">Terms</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
