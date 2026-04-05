'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore, useTenantStore } from '@/stores'

interface FormErrors {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export default function SignupPage() {
  const router = useRouter()
  const { register, isLoading, error: authError, clearError, user, isAuthenticated } = useAuthStore()
  const { clearTenant } = useTenantStore()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [localError, setLocalError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({})

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.memberships.length > 1) {
        router.push('/tenants/select')
      } else {
        router.push('/')
      }
    }
  }, [isAuthenticated, user, router])

  const validateForm = (): boolean => {
    const errors: FormErrors = {}

    if (!firstName.trim()) {
      errors.firstName = 'First name is required'
    } else if (firstName.length > 50) {
      errors.firstName = 'First name must not exceed 50 characters'
    }

    if (!lastName.trim()) {
      errors.lastName = 'Last name is required'
    } else if (lastName.length > 50) {
      errors.lastName = 'Last name must not exceed 50 characters'
    }

    if (!email.trim()) {
      errors.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please provide a valid email address'
    }

    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long'
    } else if (password.length > 128) {
      errors.password = 'Password must not exceed 128 characters'
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    clearError()

    if (!validateForm()) {
      return
    }

    clearTenant()

    try {
      await register(email, password, firstName, lastName)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Registration failed')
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
            Create your account
          </h1>
          <p className="text-center text-on-surface-variant mb-8">
            Join Atelier and start collaborating
          </p>

          {error && (
            <div className="mb-6 p-4 bg-error-container rounded-lg text-on-error-container text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-on-surface mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={`w-full px-4 py-2 rounded-lg border bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition ${
                    fieldErrors.firstName ? 'border-error' : 'border-outline-variant'
                  }`}
                  placeholder="John"
                />
                {fieldErrors.firstName && (
                  <p className="mt-1 text-xs text-error">{fieldErrors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-on-surface mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={`w-full px-4 py-2 rounded-lg border bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition ${
                    fieldErrors.lastName ? 'border-error' : 'border-outline-variant'
                  }`}
                  placeholder="Doe"
                />
                {fieldErrors.lastName && (
                  <p className="mt-1 text-xs text-error">{fieldErrors.lastName}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full px-4 py-2 rounded-lg border bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition ${
                  fieldErrors.email ? 'border-error' : 'border-outline-variant'
                }`}
                placeholder="you@example.com"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-error">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 py-2 rounded-lg border bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition ${
                  fieldErrors.password ? 'border-error' : 'border-outline-variant'
                }`}
                placeholder="••••••••"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-error">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full px-4 py-2 rounded-lg border bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition ${
                  fieldErrors.confirmPassword ? 'border-error' : 'border-outline-variant'
                }`}
                placeholder="••••••••"
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-error">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 bg-gradient-to-br from-primary to-primary-container text-white rounded-lg font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-on-surface-variant text-sm mt-6">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-primary font-semibold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
