'use client'

import { useState } from 'react'
import { membersApi } from '@/lib/api'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

interface MemberWithStats {
  id: string
  userId: string
  tenantId: string
  role: MemberRole
  joinedAt: string
  updatedAt: string
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string
  }
  taskCount: number
  isOnline: boolean
  lastActiveAt?: string
}

interface RoleUpdateModalProps {
  tenantId: string
  member: MemberWithStats
  currentUserRole: MemberRole | null
  onClose: () => void
  onSuccess: () => void
}

const ROLE_OPTIONS: { value: MemberRole; label: string; description: string }[] = [
  { value: 'ADMIN', label: 'Admin', description: 'Can manage members and all workspace settings' },
  { value: 'MEMBER', label: 'Editor', description: 'Can create and edit tasks and projects' },
  { value: 'VIEWER', label: 'Viewer', description: 'Can only view tasks and projects' },
]

export default function RoleUpdateModal({
  tenantId,
  member,
  currentUserRole,
  onClose,
  onSuccess,
}: RoleUpdateModalProps) {
  const [selectedRole, setSelectedRole] = useState<MemberRole>(member.role)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const availableRoles = currentUserRole === 'OWNER'
    ? [{ value: 'OWNER' as MemberRole, label: 'Owner', description: 'Full access to workspace' }, ...ROLE_OPTIONS]
    : ROLE_OPTIONS

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (selectedRole === member.role) {
      onClose()
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await membersApi.updateRole(tenantId, member.id, selectedRole)
      onSuccess()
    } catch (err: any) {
      setError(err.message || 'Failed to update role')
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
              <h2 className="text-xl font-bold text-on-surface">Update Role</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Change role for {member.user.firstName} {member.user.lastName}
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

          <div className="flex items-center gap-4 p-4 bg-surface-container-low rounded-lg">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-surface-container-high">
              <img
                src={member.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.user.id}`}
                alt={`${member.user.firstName} ${member.user.lastName}`}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="font-bold text-on-surface">
                {member.user.firstName} {member.user.lastName}
              </p>
              <p className="text-sm text-on-surface-variant">{member.user.email}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-3">
              Select New Role
            </label>
            <div className="space-y-2">
              {availableRoles.map((option) => (
                <label
                  key={option.value}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all ${
                    selectedRole === option.value
                      ? 'border-primary bg-primary/5'
                      : 'border-outline-variant hover:border-outline'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={selectedRole === option.value}
                    onChange={(e) => setSelectedRole(e.target.value as MemberRole)}
                    className="mt-1 text-primary focus:ring-primary"
                    disabled={isSubmitting}
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-on-surface">{option.label}</p>
                      {option.value === member.role && (
                        <span className="text-xs text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded">
                          Current
                        </span>
                      )}
                    </div>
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
              disabled={isSubmitting || selectedRole === member.role}
              className="flex-1 px-4 py-3 bg-primary text-on-primary rounded-lg font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  Updating...
                </>
              ) : (
                'Update Role'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
