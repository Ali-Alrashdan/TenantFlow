'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore, useTenantStore } from '@/stores'
import { LoadingPage } from '@/components/ui'
import type { TenantMembershipDTO } from '@shared/types'

export default function TenantSelectPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading: authLoading, loadUser } = useAuthStore()
  const { setCurrentTenant, currentTenant } = useTenantStore()

  useEffect(() => {
    loadUser()
  }, [loadUser])

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login')
    }
  }, [authLoading, isAuthenticated, router])

  useEffect(() => {
    if (currentTenant) {
      router.push('/')
    }
  }, [currentTenant, router])

  const handleSelectTenant = (membership: TenantMembershipDTO) => {
    setCurrentTenant(membership)
    router.push('/')
  }

  if (authLoading) {
    return <LoadingPage message="Loading..." />
  }

  if (!isAuthenticated || !user) {
    return null
  }

  const memberships = user.memberships || []

  if (memberships.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4">
        <div className="w-full max-w-md">
          <div className="bg-surface-container-lowest rounded-2xl shadow-lg p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center">
                <span className="material-symbols-outlined text-on-surface-variant text-3xl">
                  domain_disabled
                </span>
              </div>
            </div>

            <h1 className="text-2xl font-bold font-headline text-on-surface mb-2">
              No Workspaces Found
            </h1>
            <p className="text-on-surface-variant mb-6">
              You don&apos;t belong to any workspaces yet. Contact your administrator to get invited to a workspace.
            </p>

            <button
              onClick={() => {
                useAuthStore.getState().logout()
                router.push('/auth/login')
              }}
              className="px-6 py-2 text-on-surface-variant font-medium hover:text-on-surface transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (memberships.length === 1) {
    handleSelectTenant(memberships[0])
    return <LoadingPage message="Loading workspace..." />
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-lg">
        <div className="bg-surface-container-lowest rounded-2xl shadow-lg p-8">
          <div className="flex justify-center mb-8">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-2xl">architecture</span>
            </div>
          </div>

          <h1 className="text-2xl font-bold font-headline text-center text-on-surface mb-2">
            Select a Workspace
          </h1>
          <p className="text-center text-on-surface-variant mb-8">
            You belong to multiple workspaces. Choose one to continue.
          </p>

          <div className="space-y-3">
            {memberships.map((membership) => (
              <button
                key={membership.id}
                onClick={() => handleSelectTenant(membership)}
                className="w-full p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 hover:border-primary/50 hover:bg-surface-container transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    {membership.tenant.logo ? (
                      <img
                        src={membership.tenant.logo}
                        alt={membership.tenant.name}
                        className="w-8 h-8 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-primary">
                        business
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-on-surface group-hover:text-primary transition-colors">
                      {membership.tenant.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-on-surface-variant">
                        {membership.role.charAt(0) + membership.role.slice(1).toLowerCase()}
                      </span>
                      <span className="text-xs text-on-surface-variant">•</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                        {membership.tenant.plan}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
                    arrow_forward
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-outline-variant/30 text-center">
            <button
              onClick={() => {
                useAuthStore.getState().logout()
                router.push('/auth/login')
              }}
              className="text-sm text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Sign out and use a different account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
