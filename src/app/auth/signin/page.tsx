'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('USER')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email) {
      setError('Please enter an email address')
      return
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }

    setError('')
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        role,
        redirect: false
      })

      if (result?.error) {
        setError('Login failed. Please try again.')
        setIsLoading(false)
      } else {
        // Success - redirect immediately
        router.push('/')
        router.refresh()
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-md w-full space-y-10 relative z-10">
        <div className="text-center space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-500/50 transform hover:scale-110 transition-transform duration-300">
              <span className="text-5xl">📦</span>
            </div>
          </div>
          <div>
            <h2 className="text-4xl font-black bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent tracking-tight">
              IT Asset Inventory
            </h2>
            <p className="mt-2 text-gray-400 text-sm font-medium tracking-wide">
              Asset Management System
            </p>
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl px-6 py-4 backdrop-blur-sm">
            <p className="text-indigo-300 text-sm font-semibold">
              🔐 Demo Login - Enter any email to continue
            </p>
          </div>
        </div>

        <form onSubmit={handleDemoLogin} className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/60 rounded-3xl p-10 shadow-2xl space-y-8">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-5 py-4 flex items-center gap-3 animate-shake">
              <span className="text-red-400 text-xl">⚠️</span>
              <p className="text-red-300 text-sm font-semibold">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <label className="block text-sm font-bold text-gray-300 uppercase tracking-wider">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleDemoLogin(e)
                }
              }}
              placeholder="user@example.com"
              disabled={isLoading}
              className="w-full px-5 py-4 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300 text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              autoFocus
            />
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-bold text-gray-300 uppercase tracking-wider">
              Select Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={isLoading}
              className="w-full px-5 py-4 bg-zinc-800/50 border border-zinc-700/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-300 text-base font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="USER" className="bg-zinc-900">👤 User</option>
              <option value="IT_STAFF" className="bg-zinc-900">💼 IT Staff</option>
              <option value="ADMIN" className="bg-zinc-900">⚡ Admin</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white px-6 py-4 rounded-xl hover:from-indigo-700 hover:via-indigo-600 hover:to-purple-700 font-bold text-lg transition-all duration-300 shadow-2xl shadow-indigo-500/50 hover:shadow-indigo-500/70 hover:scale-105 flex items-center justify-center gap-3 tracking-wide disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>✓</span>
                <span>Sign In to Dashboard</span>
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <p className="text-gray-500 text-xs font-medium tracking-wide">
            Secure access to your asset management platform
          </p>
        </div>
      </div>
    </div>
  )
}