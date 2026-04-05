'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMemberships, useTenantStore, useCurrentTenant } from '@/stores'
import type { TenantMembershipDTO } from '@shared/types'

interface TenantSwitcherProps {
  isOpen: boolean
  onClose: () => void
}

export default function TenantSwitcher({ isOpen, onClose }: TenantSwitcherProps) {
  const router = useRouter()
  const memberships = useMemberships()
  const currentTenant = useCurrentTenant()
  const { setCurrentTenant } = useTenantStore()
  const [searchQuery, setSearchQuery] = useState('')

  const filteredMemberships = memberships.filter((m) =>
    m.tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.tenant.slug.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSelectTenant = (membership: TenantMembershipDTO) => {
    setCurrentTenant(membership)
    onClose()
    router.push('/')
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-700'
      case 'ADMIN':
        return 'bg-blue-100 text-blue-700'
      case 'MEMBER':
        return 'bg-green-100 text-green-700'
      case 'VIEWER':
        return 'bg-slate-100 text-slate-700'
      default:
        return 'bg-slate-100 text-slate-700'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="p-6 border-b border-surface-container-low">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold font-headline text-on-surface">
              Switch Workspace
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-surface-container-low rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-on-surface-variant">close</span>
            </button>
          </div>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search workspaces..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-outline-variant/30 bg-surface-container-low text-sm focus:ring-2 focus:ring-primary/20 outline-none transition"
            />
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
          {filteredMemberships.length === 0 ? (
            <div className="p-8 text-center">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">
                search_off
              </span>
              <p className="text-sm text-on-surface-variant">
                No workspaces found
              </p>
            </div>
          ) : (
            <div className="p-2">
              {filteredMemberships.map((membership) => {
                const isActive = membership.tenantId === currentTenant?.tenantId
                return (
                  <button
                    key={membership.id}
                    onClick={() => handleSelectTenant(membership)}
                    className={`w-full p-4 rounded-xl flex items-center gap-4 transition-all ${
                      isActive
                        ? 'bg-primary/10 border-2 border-primary/30'
                        : 'hover:bg-surface-container-low border-2 border-transparent'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      isActive ? 'bg-primary-container' : 'bg-surface-container-high'
                    }`}>
                      {membership.tenant.logo ? (
                        <img
                          src={membership.tenant.logo}
                          alt={membership.tenant.name}
                          className="w-full h-full rounded-xl object-cover"
                        />
                      ) : (
                        <span className={`text-xl font-bold ${
                          isActive ? 'text-on-primary-container' : 'text-on-surface-variant'
                        }`}>
                          {membership.tenant.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-on-surface">
                          {membership.tenant.name}
                        </p>
                        {isActive && (
                          <span className="material-symbols-outlined text-primary text-sm">
                            check_circle
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        {membership.tenant.slug}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getRoleBadgeColor(membership.role)}`}>
                        {membership.role}
                      </span>
                      <span className="text-[10px] text-on-surface-variant capitalize">
                        {membership.tenant.plan}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-surface-container-low bg-surface-container-low/50">
          <button
            onClick={() => {
              onClose()
              router.push('/tenants/create')
            }}
            className="w-full py-2.5 border-2 border-dashed border-outline-variant/50 rounded-xl text-sm font-medium text-on-surface-variant hover:border-primary hover:text-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            Create New Workspace
          </button>
        </div>
      </div>
    </div>
  )
}
