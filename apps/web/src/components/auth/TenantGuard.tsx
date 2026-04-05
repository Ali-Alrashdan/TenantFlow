'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTenantStore, useMemberships } from '@/stores'
import { LoadingPage } from '@/components/ui'

interface TenantGuardProps {
  children: React.ReactNode
}

export function TenantGuard({ children }: TenantGuardProps) {
  const router = useRouter()
  const memberships = useMemberships()
  const { currentTenant, setCurrentTenant } = useTenantStore()
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    if (memberships.length === 0) {
      router.push('/tenants/select')
      return
    }

    if (!currentTenant) {
      if (memberships.length === 1) {
        setCurrentTenant(memberships[0])
      } else {
        router.push('/tenants/select')
        return
      }
    } else {
      const stillValid = memberships.some(m => m.tenantId === currentTenant.tenantId)
      if (!stillValid) {
        if (memberships.length === 1) {
          setCurrentTenant(memberships[0])
        } else {
          router.push('/tenants/select')
          return
        }
      }
    }

    setIsInitialized(true)
  }, [currentTenant, memberships, setCurrentTenant, router])

  if (!isInitialized || !currentTenant) {
    return <LoadingPage message="Loading workspace..." />
  }

  return <>{children}</>
}
