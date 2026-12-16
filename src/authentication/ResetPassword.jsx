import React, { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast, Toaster } from 'sonner'
import { resetPasswordAPI } from '../services/allAPI'
import logo from '../assets/logo.svg'

function ResetPassword() {
    const { token } = useParams()
    const navigate = useNavigate()
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [done, setDone] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!password || !confirmPassword) {
            toast.error('Please fill in both fields')
            return
        }
        if (password !== confirmPassword) {
            toast.error('Passwords do not match')
            return
        }
        setLoading(true)
        try {
            const response = await resetPasswordAPI(token, { password })
            if (response.status === 200) {
                setDone(true)
                toast.success(response.data.message)
                setTimeout(() => navigate('/login'), 2000)
            }
        } catch (error) {
            toast.error(error?.response?.data?.message || 'Reset failed. The link may have expired.')
        } finally {
            setLoading(false)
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
                <h1 className="text-2xl font-semibold tracking-tight text-white">Set new password</h1>
                <p className="mt-1 text-sm text-gray-400">Must be at least 8 characters</p>
            </div>

            <div className="relative z-10 w-full max-w-sm rounded-xl border border-gray-700/60 bg-[#161b22] shadow-2xl shadow-black/40 p-6 sm:p-8">
                {done ? (
                    <div className="text-center">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-600/20">
                            <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <p className="text-sm text-gray-300">Password updated! Redirecting to sign in...</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="block text-sm font-medium text-gray-300">New password</label>
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(s => !s)}
                                    className="text-xs text-gray-400 hover:text-gray-200 transition"
                                    tabIndex={-1}
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Min 8 chars, upper, lower, number, symbol"
                                className="w-full rounded-lg bg-[#0d1117] border border-gray-700 text-gray-100 placeholder-gray-500 px-3 py-2.5 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirm new password</label>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Re-enter your new password"
                                className="w-full rounded-lg bg-[#0d1117] border border-gray-700 text-gray-100 placeholder-gray-500 px-3 py-2.5 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                            />
                            {confirmPassword && password !== confirmPassword && (
                                <p className="text-red-400 text-xs mt-1">Passwords do not match</p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-green-600 hover:bg-green-500 active:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm py-2.5 transition focus:outline-none focus:ring-2 focus:ring-green-500/50"
                        >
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
