'use client'

import { useState, useRef, useEffect } from 'react'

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

interface MemberActionsMenuProps {
  member: MemberWithStats
  canEdit: boolean
  canRemove: boolean
  onEditRole: () => void
  onRemove: () => void
}

export default function MemberActionsMenu({
  member,
  canEdit,
  canRemove,
  onEditRole,
  onRemove,
}: MemberActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="material-symbols-outlined text-outline-variant hover:text-on-surface transition-colors p-1 rounded hover:bg-surface-container-low"
      >
        more_vert
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-48 bg-surface-container-lowest rounded-lg shadow-xl border border-outline-variant/20 py-1 z-50">
          {canEdit && (
            <button
              onClick={() => {
                setIsOpen(false)
                onEditRole()
              }}
              className="w-full px-4 py-2.5 text-left text-sm text-on-surface hover:bg-surface-container-low transition-colors flex items-center gap-3"
            >
              <span className="material-symbols-outlined text-lg text-on-surface-variant">edit</span>
              Change Role
            </button>
          )}
          {canRemove && (
            <button
              onClick={() => {
                setIsOpen(false)
                onRemove()
              }}
              className="w-full px-4 py-2.5 text-left text-sm text-error hover:bg-error-container/30 transition-colors flex items-center gap-3"
            >
              <span className="material-symbols-outlined text-lg">person_remove</span>
              Remove Member
            </button>
          )}
        </div>
      )}
    </div>
  )
}
