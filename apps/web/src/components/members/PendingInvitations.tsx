'use client'

import { useState } from 'react'

type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER'

interface InvitationDTO {
  id: string
  tenantId: string
  email: string
  role: MemberRole
  token: string
  expiresAt: string
  acceptedAt?: string
  createdAt: string
  invitedBy: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
}

interface PendingInvitationsProps {
  invitations: InvitationDTO[]
  onCancel: (invitationId: string) => Promise<void>
  onResend: (invitationId: string) => Promise<void>
}

const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Editor',
  VIEWER: 'Viewer',
}

export default function PendingInvitations({
  invitations,
  onCancel,
  onResend,
}: PendingInvitationsProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const handleCancel = async (id: string) => {
    setLoadingId(id)
    try {
      await onCancel(id)
    } finally {
      setLoadingId(null)
    }
  }

  const handleResend = async (id: string) => {
    setLoadingId(id)
    try {
      await onResend(id)
    } finally {
      setLoadingId(null)
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMinutes = Math.floor(diffMs / (1000 * 60))

    if (diffDays > 0) return `${diffDays}d ago`
    if (diffHours > 0) return `${diffHours}h ago`
    if (diffMinutes > 0) return `${diffMinutes}m ago`
    return 'Just now'
  }

  const getExpiryStatus = (expiresAt: string) => {
    const expiry = new Date(expiresAt)
    const now = new Date()
    const diffMs = expiry.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays <= 0) return { text: 'Expired', color: 'text-error' }
    if (diffDays <= 2) return { text: `Expires in ${diffDays}d`, color: 'text-tertiary' }
    return { text: `Expires in ${diffDays}d`, color: 'text-on-surface-variant' }
  }

  if (invitations.length === 0) return null

  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/15 overflow-hidden">
      <div className="p-4 border-b border-surface-container flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-tertiary-container/30 flex items-center justify-center">
            <span className="material-symbols-outlined text-tertiary text-lg">mail</span>
          </div>
          <div>
            <h3 className="font-bold text-on-surface">Pending Invitations</h3>
            <p className="text-xs text-on-surface-variant">
              {invitations.length} invitation{invitations.length !== 1 ? 's' : ''} awaiting response
            </p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-surface-container">
        {invitations.map((invitation) => {
          const expiryStatus = getExpiryStatus(invitation.expiresAt)
          const isLoading = loadingId === invitation.id

          return (
            <div
              key={invitation.id}
              className="p-4 flex items-center justify-between hover:bg-surface-container-low/30 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-surface-variant">person</span>
                </div>
                <div>
                  <p className="font-medium text-on-surface">{invitation.email}</p>
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <span className="px-2 py-0.5 rounded bg-surface-container-high">
                      {ROLE_LABELS[invitation.role]}
                    </span>
                    <span>•</span>
                    <span>Sent {formatTimeAgo(invitation.createdAt)}</span>
                    <span>•</span>
                    <span className={expiryStatus.color}>{expiryStatus.text}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleResend(invitation.id)}
                  disabled={isLoading}
                  className="px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1"
                >
                  {isLoading ? (
                    <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                  ) : (
                    <span className="material-symbols-outlined text-sm">refresh</span>
                  )}
                  Resend
                </button>
                <button
                  onClick={() => handleCancel(invitation.id)}
                  disabled={isLoading}
                  className="px-3 py-1.5 text-sm font-medium text-error hover:bg-error/10 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                  Cancel
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
