'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TenantMembershipDTO } from '@shared/types'
import type { WorkspaceMember } from '@shared/types'
import { tenantApi } from '@/lib/api'

interface TenantState {
  currentTenant: TenantMembershipDTO | null
  members: WorkspaceMember[]
  isLoading: boolean
  error: string | null

  setCurrentTenant: (tenant: TenantMembershipDTO | null) => void
  loadMembers: () => Promise<void>
  clearTenant: () => void
}

export const useTenantStore = create<TenantState>()(
  persist(
    (set, get) => ({
      currentTenant: null,
      members: [],
      isLoading: false,
      error: null,

      setCurrentTenant: (tenant: TenantMembershipDTO | null) => {
        set({ currentTenant: tenant, members: [], error: null })
      },

      loadMembers: async () => {
        const { currentTenant } = get()
        if (!currentTenant) return

        set({ isLoading: true, error: null })
        try {
          const members = await tenantApi.getMembers(currentTenant.tenantId)
          set({ members, isLoading: false })
        } catch (err: any) {
          set({
            error: err.message || 'Failed to load members',
            isLoading: false,
          })
        }
      },

      clearTenant: () => {
        set({
          currentTenant: null,
          members: [],
          isLoading: false,
          error: null,
        })
      },
    }),
    {
      name: 'tenant-storage',
      partialize: (state) => ({
        currentTenant: state.currentTenant,
      }),
    }
  )
)

export function useCurrentTenant(): TenantMembershipDTO | null {
  return useTenantStore((state) => state.currentTenant)
}

export function useTenantId(): string | null {
  return useTenantStore((state) => state.currentTenant?.tenantId || null)
}

export function useTenantMembers(): WorkspaceMember[] {
  return useTenantStore((state) => state.members)
}

export function useCurrentRole(): string | null {
  return useTenantStore((state) => state.currentTenant?.role || null)
}

export function useCanCreate(): boolean {
  const role = useTenantStore((state) => state.currentTenant?.role)
  return role === 'OWNER' || role === 'ADMIN' || role === 'MEMBER'
}

export function useCanManage(): boolean {
  const role = useTenantStore((state) => state.currentTenant?.role)
  return role === 'OWNER' || role === 'ADMIN'
}
