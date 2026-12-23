import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { useFormik } from 'formik'
import { toast, Toaster } from 'sonner'
import { googleUser, loginUser, registerUser } from '../services/allAPI'
import { loginSchema, registerSchema } from './Validation'
import { useSocketActions } from '../context/socketHooks'
import './auth.css'

const GOOGLE_MAX_WIDTH = 400 // the widest button Google will draw

const SIGN_IN_FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'you@example.com' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', placeholder: 'Your password' },
]

const SIGN_UP_FIELDS = [
  { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', placeholder: 'At least 3 characters' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'you@example.com' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', placeholder: 'At least 6 characters' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', placeholder: 'Enter it again' },
]

const fieldId = (name) => `auth-${name}`
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Follow the theme picked on the landing page
const readTheme = () => {
  try {
    return localStorage.getItem('landing-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

// commonAPI returns failed requests instead of throwing them, so check the status here
const send = async (request) => {
  const response = await request
  if (response?.status !== 200) throw response
  return response.data
}

const errorMessage = (error, fallback) => {
  const reply = error?.response
  if (!reply) return error?.request ? 'Could not reach the server. Check your connection and try again.' : fallback
  if (reply.status >= 500) return fallback
  const message = typeof reply.data === 'string' ? reply.data : reply.data?.message
  return typeof message === 'string' && message ? message : fallback
}

function LogoMark({ size, left, right, viewBox = '5 5 54 54', className }) {
  return (
    <svg className={className} viewBox={viewBox} width={size} height={size} aria-hidden="true">
      <path fill={left} d="M6 6H17V47H40V58H6Z" />
      <path fill={right} d="M24 40V6H34L47 25V6H58V58H47V44L35 26V40Z" />
    </svg>
  )
}

// Google draws its button at a fixed pixel width, so measure the column and redraw when it changes
function GoogleButton({ text, onSuccess, onError }) {
  const box = useRef(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const measure = () => setWidth(Math.min(GOOGLE_MAX_WIDTH, Math.floor(box.current?.clientWidth ?? 0)))
    let timer
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(measure, 150)
    })
    measure()
    observer.observe(box.current)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [])

  return (
    <div ref={box} className="auth-google">
      {width > 0 && (
        <GoogleLogin theme="outline" size="large" text={text} width={width} onSuccess={onSuccess} onError={onError} />
      )}
    </div>
  )
}

function Auth({ register = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { connectSocket } = useSocketActions()
  const [theme] = useState(readTheme)
  const [showPassword, setShowPassword] = useState(false)
  const mounted = useRef(false)

  useEffect(() => {
    const notice = location.state?.notice
    if (!notice) return
    toast.error(notice)
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // Leave the toast up for a moment, and don't redirect someone who has already moved on
  const goTo = async (path, delay) => {
    await wait(delay)
    if (mounted.current) navigate(path)
  }

  const startSession = async (data) => {
    const user = data.existingUser ?? data.newUser
    if (!user || !data.token) throw new Error('Incomplete login response')

    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('userDetails', JSON.stringify(user))
    connectSocket(data.token)

    const isAdmin = user.role?.toLowerCase() === 'admin'
    toast.success(isAdmin ? 'Admin Login successful' : data.message || 'Login successful')
    await goTo(isAdmin ? '/admin' : '/language', 1000)
  }

  const signUp = async ({ username, email, password }) => {
    try {
      const data = await send(registerUser({ username, email, password }))
      toast.success(data.message || 'Registration successful')
      await goTo('/login', 1500)
    } catch (error) {
      toast.error(errorMessage(error, 'Registration failed. Please try again.'))
    }
  }

  const signIn = async ({ email, password }) => {
    try {
      await startSession(await send(loginUser({ email, password })))
    } catch (error) {
      toast.error(errorMessage(error, 'Login failed. Please try again.'))
    }
  }

  const handleGoogleLogin = async ({ credential }) => {
    try {
      // Only Google's signed token is sent: the server verifies it and reads the identity itself
      await startSession(await send(googleUser({ credential })))
    } catch (error) {
      toast.error(errorMessage(error, 'Google sign-in failed. Please try again.'))
    }
  }

  const formik = useFormik({
    initialValues: { username: '', email: '', password: '', confirmPassword: '' },
    validationSchema: register ? registerSchema : loginSchema,
    onSubmit: register ? signUp : signIn,
  })

  const fields = register ? SIGN_UP_FIELDS : SIGN_IN_FIELDS

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (formik.isSubmitting) return
    const problems = await formik.validateForm()
    const firstProblem = fields.find(({ name }) => problems[name])
    if (firstProblem) document.getElementById(fieldId(firstProblem.name))?.focus()
    await formik.submitForm()
  }

  const submitLabel = register ? 'Create account' : 'Sign in'
  const busyLabel = register ? 'Creating account…' : 'Signing in…'

  return (
    <div className="auth" data-theme={theme}>
      <aside className="auth-side">
        <LogoMark className="auth-art" size={600} viewBox="6 6 52 52" left="var(--art-l)" right="var(--art-n)" />
        <Link className="auth-brand" to="/">
          <LogoMark size={30} left="#ffffff" right="#66c2dd" />
          LangNest
        </Link>
        <div className="auth-pitch">
          <p className="auth-headline">Where Developers Ask, Learn, and Grow Together.</p>
          <p className="auth-intro">Post a question, share a snippet, and get feedback from developers who use your stack.</p>
        </div>
      </aside>

      <main className="auth-main">
        <div className={`auth-column ${register ? 'is-register' : ''}`}>
          <Link className="auth-brand-mobile" to="/">
            <LogoMark size={28} left="var(--logo-l)" right="var(--logo-n)" />
            LangNest
          </Link>

          <div>
            <h1>{register ? 'Create your account' : 'Sign in to LangNest'}</h1>
            <p className="auth-switch">
              {register ? 'Already have an account? ' : 'New to LangNest? '}
              <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
            </p>
          </div>

          <GoogleButton
            text={register ? 'signup_with' : 'signin_with'}
            onSuccess={handleGoogleLogin}
            onError={() => toast.error('Google sign-in failed. Please try again.')}
          />

          <div className="auth-divider">or use your email</div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-fields">
              {fields.map(({ name, label, type, autoComplete, placeholder }) => {
                const id = fieldId(name)
                const error = formik.touched[name] && formik.errors[name]
                const hasToggle = name === 'password'

                return (
                  <div className="auth-field" key={name}>
                    <label htmlFor={id}>{label}</label>
                    <div className="auth-control">
                      <input
                        id={id}
                        className={hasToggle ? 'has-toggle' : undefined}
                        type={type === 'password' && showPassword ? 'text' : type}
                        autoComplete={autoComplete}
                        placeholder={placeholder}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${id}-error` : undefined}
                        {...formik.getFieldProps(name)}
                      />
                      {hasToggle && (
                        <button
                          type="button"
                          className="auth-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onMouseDown={(event) => event.preventDefault()} // keep focus in the field
                          onClick={() => setShowPassword((shown) => !shown)}
                        >
                          {showPassword ? <FiEyeOff size={20} aria-hidden="true" /> : <FiEye size={20} aria-hidden="true" />}
                        </button>
                      )}
                    </div>
                    {error && <p id={`${id}-error`} className="auth-error" role="alert">{error}</p>}
                  </div>
                )
              })}
            </div>

            {!register && (
              <p className="auth-forgot">
                <Link to="/forgot-password" state={{ email: formik.values.email.trim() }}>Forgot password?</Link>
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? busyLabel : submitLabel}
            </button>
          </form>
        </div>
      </main>

      <Toaster position="top-center" richColors theme={theme} />
    </div>
  )
}

export default Auth
