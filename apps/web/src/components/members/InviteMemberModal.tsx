'use client'

import { useState } from 'react'
import { invitationsApi } from '@/lib/api'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

interface InviteMemberModalProps {
  tenantId: string
  currentUserRole: MemberRole | null
  onClose: () => void
  onSuccess: () => void
}

const ROLE_OPTIONS: { value: MemberRole; label: string; description: string }[] = [
  { value: 'ADMIN', label: 'Admin', description: 'Can manage members and all workspace settings' },
  { value: 'MEMBER', label: 'Editor', description: 'Can create and edit tasks and projects' },
  { value: 'VIEWER', label: 'Viewer', description: 'Can only view tasks and projects' },
]

export default function InviteMemberModal({
  tenantId,
  currentUserRole,
  onClose,
  onSuccess,
}: InviteMemberModalProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('MEMBER')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const availableRoles = currentUserRole === 'OWNER'
    ? [{ value: 'OWNER' as MemberRole, label: 'Owner', description: 'Full access to workspace' }, ...ROLE_OPTIONS]
    : ROLE_OPTIONS

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!email.trim()) {
      setError('Email is required')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await invitationsApi.create(tenantId, email.trim().toLowerCase(), role)
      onSuccess()
    } catch (err: any) {
      setError(err.message || 'Failed to send invitation')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="p-6 border-b border-surface-container">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-on-surface">Invite Team Member</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Send an invitation to join your workspace
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-surface-container-low rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-on-surface-variant">close</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-error-container rounded-lg flex items-start gap-3">
              <span className="material-symbols-outlined text-error">error</span>
              <p className="text-sm text-on-error-container">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-on-surface mb-2">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={isSubmitting}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-3">
              Role
            </label>
            <div className="space-y-2">
              {availableRoles.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all ${
                    role === option.value
                      ? 'border-primary bg-primary/5'
                      : 'border-outline-variant hover:border-outline'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={role === option.value}
                    onChange={(e) => setRole(e.target.value as MemberRole)}
                    className="mt-1 text-primary focus:ring-primary"
                    disabled={isSubmitting}
                  />
                  <div>
                    <p className="font-medium text-on-surface">{option.label}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{option.description}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-outline-variant rounded-lg text-on-surface font-medium hover:bg-surface-container-low transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  Sending...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-lg">send</span>
                  Send Invitation
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-on-surface-variant text-center">
            The invitation will expire in 7 days. No email will be sent — share the link manually if needed.
          </p>
        </form>
      </div>
    </div>
  )
}
