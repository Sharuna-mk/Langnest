import React, { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import banner from '../../assets/landing/banner.jpg'

function Banner() {
  const [error, setError] = useState('')
  const email = useRef(null)
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault()
    if (email.current.value.trim() && email.current.validity.valid) {
      navigate('/register')
      return
    }
    setError('Enter an email address, like name@example.com.')
    email.current.focus()
  }

  return (
    <section className="lp-join">
      <h2 className="lp-anim">Unlock Your Developer Potential</h2>
      <form className="lp-form" noValidate onSubmit={handleSubmit}>
        <input
          ref={email}
          className="lp-email"
          name="email"
          type="email"
          placeholder="email"
          aria-label="Email"
          aria-invalid={error ? true : undefined}
          aria-describedby="lp-email-message"
          autoComplete="off"
          onChange={() => setError('')}
        />
        <button type="submit">Subscribe</button>
      </form>
      <p id="lp-email-message" className="lp-message" role="status">{error}</p>
      <div className="lp-shot">
        <img src={banner} alt="Tilted screens showing a LangNest feed next to a code editor" />
      </div>
    </section>
  )
}

export default Banner
