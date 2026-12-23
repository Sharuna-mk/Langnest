import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { toast, Toaster } from 'sonner'
import { forgotPasswordAPI } from '../services/allAPI'
import logo from '../assets/logo.svg'

function ForgotPassword() {
    const location = useLocation()
    // The login page passes along what was already typed
    const [email, setEmail] = useState(() => String(location.state?.email || ''))
    const [loading, setLoading] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (loading) return
        if (!email.trim()) {
            setError('Enter your email address')
            return
        }
        setError('')
        setLoading(true)
        const response = await forgotPasswordAPI({ email: email.trim() })
        setLoading(false)
        const status = response?.status || response?.response?.status
        if (status === 200) {
            setSent(true)
        } else if (status === 429) {
            setError('Too many requests. Please try again later.')
        } else if (status === 400) {
            setError(response?.response?.data?.message || 'Enter a valid email address')
        } else {
            toast.error('Something went wrong. Please try again.')
        }
    }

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
                <h1 className="text-2xl font-semibold tracking-tight text-white">Forgot password?</h1>
                <p className="mt-1 text-sm text-gray-400">
                    {sent ? "Check your inbox" : "We'll send a reset link to your email"}
                </p>
            </div>

            <div className="relative z-10 w-full max-w-sm rounded-xl border border-gray-700/60 bg-[#161b22] shadow-2xl shadow-black/40 p-6 sm:p-8">
                {sent ? (
                    <div className="text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-600/20">
                            <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-sm text-gray-300 leading-relaxed">
                            If <span className="text-white font-medium">{email}</span> is registered,
                            you'll receive a password reset link shortly.
                        </p>
                        <p className="mt-2 text-xs text-gray-500">The link expires in 1 hour.</p>
                        <Link
                            to="/login"
                            className="mt-6 inline-block text-sm text-green-400 hover:text-green-300 font-medium"
                        >
                            Back to sign in
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                            <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
                            <input
                                id="forgot-email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setError('') }}
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? 'forgot-email-error' : undefined}
                                placeholder="you@example.com"
                                className="w-full rounded-lg bg-[#0d1117] border border-gray-700 text-gray-100 placeholder-gray-500 px-3 py-2.5 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                            />
                        </div>

                        <p id="forgot-email-error" role="alert" aria-live="polite" className="text-red-400 text-xs min-h-4 -mt-2">{error}</p>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-green-600 hover:bg-green-500 active:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-2.5 transition focus:outline-none focus:ring-2 focus:ring-green-500/50"
                        >
                            {loading ? 'Sending...' : 'Send reset link'}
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

export default ForgotPassword
