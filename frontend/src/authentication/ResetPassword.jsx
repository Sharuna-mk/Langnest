import React, { useEffect, useRef, useState } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { checkResetTokenAPI, resetPasswordAPI } from '../services/allAPI'
import { PASSWORD_RULES, passwordChecks, passwordIsValid } from '../user/components/settings/settingsData'
import logo from '../assets/logo.svg'

const INPUT = 'w-full rounded-lg bg-[#0d1117] border border-gray-700 text-gray-100 placeholder-gray-500 px-3 py-2.5 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition'
const BUTTON = 'w-full rounded-lg bg-green-600 hover:bg-green-500 active:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-2.5 transition focus:outline-none focus:ring-2 focus:ring-green-500/50'

const statusOf = (response) => response?.status || response?.response?.status

function ResetPassword() {
    const { token } = useParams()
    const navigate = useNavigate()
    const [phase, setPhase] = useState('checking') // checking | invalid | ready | done | unreachable
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [attempt, setAttempt] = useState(0)
    const redirectTimer = useRef(null)

    // Find out at once whether the link still works, instead of after the password is typed
    useEffect(() => {
        let live = true
        checkResetTokenAPI(token).then((response) => {
            if (!live) return
            const status = statusOf(response)
            setPhase(status === 200 ? 'ready' : status === 400 ? 'invalid' : 'unreachable')
        })
        return () => { live = false }
    }, [token, attempt])

    useEffect(() => () => clearTimeout(redirectTimer.current), [])

    const checks = passwordChecks(password)
    const mismatch = Boolean(confirmPassword) && password !== confirmPassword
    const ready = passwordIsValid(password) && password === confirmPassword

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (loading) return
        if (!passwordIsValid(password)) {
            setError('Choose a password that meets every rule below')
            return
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match')
            return
        }
        setError('')
        setLoading(true)
        const response = await resetPasswordAPI(token, { password })
        setLoading(false)
        const status = statusOf(response)
        if (status === 200) {
            setPhase('done')
            redirectTimer.current = setTimeout(() => navigate('/login'), 2000)
        } else if (status === 429) {
            setError('Too many attempts. Please try again later.')
        } else if (status === 400 && !response?.response?.data?.field) {
            setPhase('invalid')
        } else {
            setError(response?.response?.data?.message || 'Something went wrong. Please try again.')
        }
    }

    const heading = {
        checking: ['Reset password', 'Checking your link...'],
        invalid: ['Link expired', 'This reset link can no longer be used'],
        unreachable: ['Reset password', "We couldn't check your link"],
        ready: ['Set new password', 'Choose a strong password'],
        done: ['Password updated', 'You can now sign in'],
    }[phase]

    return (
        <div className="min-h-screen w-full bg-[#0d1117] text-gray-200 flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
            {/* ambient glow */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-green-600/10 blur-3xl" />
                <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />
            </div>

            {/* logo + heading */}
            <div className="relative z-10 flex flex-col items-center mb-6">
                <img src={logo} alt="LangNest" className="w-7 h-7 mb-3" />
                <h1 className="text-2xl font-semibold tracking-tight text-white">{heading[0]}</h1>
                <p className="mt-1 text-sm text-gray-400">{heading[1]}</p>
            </div>

            <div className="relative z-10 w-full max-w-sm rounded-xl border border-gray-700/60 bg-[#161b22] shadow-2xl shadow-black/40 p-6 sm:p-8">
                {phase === 'checking' && (
                    <p role="status" className="text-center text-sm text-gray-400">Please wait...</p>
                )}

                {phase === 'invalid' && (
                    <div role="alert" className="text-center">
                        <p className="text-sm text-gray-300 leading-relaxed">
                            This link is invalid, has already been used, or has expired. Reset links work once and last 1 hour.
                        </p>
                        <Link to="/forgot-password" className="mt-5 block w-full rounded-lg bg-green-600 hover:bg-green-500 text-white font-semibold text-sm py-2.5 transition">
                            Get a new link
                        </Link>
                        <Link to="/login" className="mt-4 inline-block text-xs text-gray-500 hover:text-gray-300 transition">
                            Back to sign in
                        </Link>
                    </div>
                )}

                {phase === 'unreachable' && (
                    <div role="alert" className="text-center">
                        <p className="text-sm text-gray-300">Check your connection and try again.</p>
                        <button type="button" onClick={() => { setPhase('checking'); setAttempt((n) => n + 1) }} className={`mt-5 ${BUTTON}`}>
                            Try again
                        </button>
                    </div>
                )}

                {phase === 'done' && (
                    <div className="text-center" role="status">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-600/20">
                            <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-sm text-gray-300">Password updated! You were signed out on all devices. Redirecting to sign in...</p>
                        <Link to="/login" className="mt-4 inline-block text-sm text-green-400 hover:text-green-300 font-medium">Sign in now</Link>
                    </div>
                )}

                {phase === 'ready' && (
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="reset-password" className="block text-sm font-medium text-gray-300">New password</label>
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((s) => !s)}
                                    aria-pressed={showPassword}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    className="text-xs text-gray-400 hover:text-gray-200 transition"
                                >
                                    {showPassword ? <FiEyeOff size={18} aria-hidden="true" /> : <FiEye size={18} aria-hidden="true" />}
                                </button>
                            </div>
                            <input
                                id="reset-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                autoFocus
                                maxLength={128}
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setError('') }}
                                aria-describedby="reset-rules"
                                className={INPUT}
                            />
                            <ul id="reset-rules" aria-label="Password rules" className="mt-2 space-y-1">
                                {PASSWORD_RULES.map((rule, index) => (
                                    <li key={rule} className={`text-xs ${checks[index] ? 'text-green-400' : 'text-gray-500'}`}>
                                        <span aria-hidden="true">{checks[index] ? '✓' : '○'}</span> {rule}
                                        <span className="sr-only">{checks[index] ? ' (done)' : ' (not yet)'}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <label htmlFor="reset-confirm" className="block text-sm font-medium text-gray-300 mb-1.5">Confirm new password</label>
                            <input
                                id="reset-confirm"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                maxLength={128}
                                value={confirmPassword}
                                onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
                                aria-invalid={mismatch}
                                aria-describedby={mismatch ? 'reset-mismatch' : undefined}
                                className={INPUT}
                            />
                            {mismatch && <p id="reset-mismatch" className="text-red-400 text-xs mt-1">Passwords do not match</p>}
                        </div>

                        <p role="alert" aria-live="polite" className="text-red-400 text-xs min-h-4">{error}</p>

                        <button type="submit" disabled={loading || !ready} className={BUTTON}>
                            {loading ? 'Resetting...' : 'Reset password'}
                        </button>

                        <div className="text-center">
                            <Link to="/login" className="text-xs text-gray-500 hover:text-gray-300 transition">
                                Back to sign in
                            </Link>
                        </div>
                    </form>
                )}
            </div>

            <Toaster position="top-center" richColors />
        </div>
    )
}

export default ResetPassword
