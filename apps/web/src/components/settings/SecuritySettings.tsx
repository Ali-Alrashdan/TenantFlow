'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore, useTenantStore } from '@/stores'
import { userApi, sessionApi } from '@/lib/api'

export default function SecuritySettings() {
  const router = useRouter()
  const { logout } = useAuthStore()
  const { clearTenant } = useTenantStore()
  
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(null)

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }

    setIsChangingPassword(true)
    try {
      await userApi.changePassword({ currentPassword, newPassword })
      setPasswordSuccess('Password changed successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleLogoutAllSessions = async () => {
    setIsLoggingOutAll(true)
    try {
      await sessionApi.revokeAllIncludingCurrent()
      await logout()
      clearTenant()
      router.push('/auth/login')
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to logout all sessions')
      setIsLoggingOutAll(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-surface-container-lowest rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-error/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-error">lock</span>
          </div>
          <div>
            <h3 className="text-lg font-bold font-headline text-on-surface">
              Change Password
            </h3>
            <p className="text-sm text-on-surface-variant">
              Update your account password
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
                required
                minLength={8}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-2">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
                required
                minLength={8}
              />
            </div>
          </div>

          {passwordError && (
            <div className="p-3 bg-error-container/20 border border-error/30 rounded-lg">
              <p className="text-sm text-error">{passwordError}</p>
            </div>
          )}

          {passwordSuccess && (
            <div className="p-3 bg-green-100 border border-green-300 rounded-lg">
              <p className="text-sm text-green-700">{passwordSuccess}</p>
            </div>
          )}

          <div className="pt-4 border-t border-surface-container-low flex justify-end">
            <button
              type="submit"
              disabled={isChangingPassword}
              className="px-6 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-lg font-label font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
            >
              {isChangingPassword ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-surface-container-lowest rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-error/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-error">shield</span>
          </div>
          <div>
            <h3 className="text-lg font-bold font-headline text-on-surface">
              Account Security
            </h3>
            <p className="text-sm text-on-surface-variant">
              Manage your account security settings
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-on-surface-variant">
                  verified_user
                </span>
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    Two-Factor Authentication
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Add an extra layer of security to your account
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-surface-container-high text-on-surface-variant text-xs font-medium rounded-full">
                Coming Soon
              </span>
            </div>
          </div>

          <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-on-surface-variant">
                  key
                </span>
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    API Keys
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Manage API keys for integrations
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-surface-container-high text-on-surface-variant text-xs font-medium rounded-full">
                Coming Soon
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-surface-container-low">
          <div className="p-4 bg-error/5 rounded-xl border border-error/20">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-error mt-0.5">
                warning
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-on-surface">
                  Sign out of all devices
                </p>
                <p className="text-xs text-on-surface-variant mt-1">
                  This will sign you out of all devices including this one. You will need to sign in again.
                </p>
                <button
                  onClick={handleLogoutAllSessions}
                  disabled={isLoggingOutAll}
                  className="mt-3 px-4 py-2 bg-error text-on-error rounded-lg text-sm font-medium hover:bg-error/90 transition-colors disabled:opacity-50"
                >
                  {isLoggingOutAll ? 'Signing out...' : 'Sign Out All Devices'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
