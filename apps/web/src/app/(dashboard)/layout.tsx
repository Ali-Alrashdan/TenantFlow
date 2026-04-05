'use client'

import { useState } from 'react'
import SideNavBar from '@/components/layout/SideNavBar'
import TopNavBar from '@/components/layout/TopNavBar'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { TenantGuard } from '@/components/auth/TenantGuard'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <ProtectedRoute>
      <TenantGuard>
        <div className="flex h-screen overflow-hidden">
          <SideNavBar open={sidebarOpen} />
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <TopNavBar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
            <div className="flex-1 overflow-y-auto bg-surface">
              {children}
            </div>
          </main>
        </div>
      </TenantGuard>
    </ProtectedRoute>
  )
}
