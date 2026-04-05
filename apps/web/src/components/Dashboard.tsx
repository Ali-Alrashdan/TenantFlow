'use client'

import { useState } from 'react'
import SideNavBar from './layout/SideNavBar'
import TopNavBar from './layout/TopNavBar'
import DashboardContent from './dashboard/DashboardContent'

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="flex h-screen overflow-hidden">
      <SideNavBar open={sidebarOpen} />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavBar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <DashboardContent />
      </main>
    </div>
  )
}
