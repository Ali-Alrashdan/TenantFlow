'use client'

import { useState } from 'react'
import { useAuthStore, useUser } from '@/stores'
import { userApi } from '@/lib/api'

export default function ProfileSettings() {
  const user = useUser()
  const { loadUser } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [firstName, setFirstName] = useState(user?.firstName || '')
  const [lastName, setLastName] = useState(user?.lastName || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      await userApi.updateProfile({ firstName, lastName })
      await loadUser()
      setSuccess('Profile updated successfully')
    } catch (err: any) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="bg-surface-container-lowest rounded-xl p-6">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary">person</span>
        </div>
        <div>
          <h3 className="text-lg font-bold font-headline text-on-surface">
            Profile Settings
          </h3>
          <p className="text-sm text-on-surface-variant">
            Update your personal information
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-6 mb-6">
          <div className="relative">
            <img
              src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
              alt="Profile"
              className="w-20 h-20 rounded-full border-2 border-outline-variant/30 object-cover"
            />
            <button
              type="button"
              className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary-container text-on-primary-container rounded-full flex items-center justify-center shadow-lg hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-sm">edit</span>
            </button>
          </div>
          <div>
            <p className="text-sm font-medium text-on-surface">{user?.email}</p>
            <p className="text-xs text-on-surface-variant">
              Click to upload a new avatar
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">
              First Name
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-2">
              Last Name
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 outline-none transition text-on-surface"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-on-surface mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={user?.email || ''}
            disabled
            className="w-full px-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-low text-on-surface-variant cursor-not-allowed"
          />
          <p className="text-xs text-on-surface-variant mt-1">
            Contact support to change your email address
          </p>
        </div>

        {error && (
          <div className="p-3 bg-error-container/20 border border-error/30 rounded-lg">
            <p className="text-sm text-error">{error}</p>
          </div>
        )}

        {success && (
          <div className="p-3 bg-green-100 border border-green-300 rounded-lg">
            <p className="text-sm text-green-700">{success}</p>
          </div>
        )}

        <div className="pt-4 border-t border-surface-container-low flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-lg font-label font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
