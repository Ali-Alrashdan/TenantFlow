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

interface RemoveMemberModalProps {
  tenantId: string
  member: MemberWithStats
  onClose: () => void
  onSuccess: () => void
}

export default function RemoveMemberModal({
  tenantId,
  member,
  onClose,
  onSuccess,
}: RemoveMemberModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRemove = async () => {
    setIsSubmitting(true)
    setError(null)

    try {
      await membersApi.remove(tenantId, member.id)
      onSuccess()
    } catch (err: any) {
      setError(err.message || 'Failed to remove member')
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
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-error-container flex items-center justify-center">
                <span className="material-symbols-outlined text-error">warning</span>
              </div>
              <h2 className="text-xl font-bold text-on-surface">Remove Member</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-surface-container-low rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-on-surface-variant">close</span>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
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

          <div className="space-y-3">
            <p className="text-on-surface">
              Are you sure you want to remove this member from the workspace?
            </p>
            <ul className="text-sm text-on-surface-variant space-y-1">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-sm mt-0.5">check</span>
                They will lose access to all projects and tasks
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-sm mt-0.5">check</span>
                Their assigned tasks will be unassigned
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-sm mt-0.5">check</span>
                They can be re-invited later if needed
              </li>
            </ul>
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
              onClick={handleRemove}
              disabled={isSubmitting}
              className="flex-1 px-4 py-3 bg-error text-on-error rounded-lg font-medium hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  Removing...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-lg">person_remove</span>
                  Remove Member
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
