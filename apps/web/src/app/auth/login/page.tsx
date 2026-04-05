'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore, useTenantStore } from '@/stores'

export default function LoginPage() {
  const router = useRouter()
  const { login, isLoading, error: authError, clearError, user, isAuthenticated } = useAuthStore()
  const { clearTenant } = useTenantStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')

  // Reset loading state on mount (in case it was stuck from previous session)
  useEffect(() => {
    useAuthStore.setState({ isLoading: false, error: null })
    // Clear any stale auth state from localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('auth-storage')
      if (stored) {
        try {
          const parsed = JSON.parse(stored)
          if (parsed.state?.isLoading) {
            parsed.state.isLoading = false
            localStorage.setItem('auth-storage', JSON.stringify(parsed))
          }
        } catch {}
      }
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.memberships.length > 1) {
        router.push('/tenants/select')
      } else {
        router.push('/')
      }
    }
  }, [isAuthenticated, user, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    clearError()
    clearTenant()

    try {
      await login(email, password)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Login failed')
    }
  }

  const error = localError || authError

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md">
        <div className="bg-surface-container-lowest rounded-2xl shadow-lg p-8">
          <div className="flex justify-center mb-8">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-2xl">architecture</span>
            </div>
          </div>

          <h1 className="text-2xl font-bold font-headline text-center text-on-surface mb-2">
            Welcome to Atelier
          </h1>
          <p className="text-center text-on-surface-variant mb-8">
            Sign in to your workspace
          </p>

          {error && (
            <div className="mb-6 p-4 bg-error-container rounded-lg text-on-error-container text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition"
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 bg-gradient-to-br from-primary to-primary-container text-white rounded-lg font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-on-surface-variant text-sm mt-6">
            Don't have an account?{' '}
            <Link href="/auth/signup" className="text-primary font-semibold hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
