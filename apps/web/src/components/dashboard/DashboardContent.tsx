'use client'

import { useEffect, useState } from 'react'
import StatCard from './StatCard'
import ProjectCard from './ProjectCard'
import ActivityFeed from './ActivityFeed'
import { useTenantId } from '@/stores'

interface DashboardStats {
  totalProjects: number
  openTasks: number
  urgentTasks: number
  activeMembers: number
  dueSoonTasks?: number
  completionRate?: number
}

export default function DashboardContent() {
  const tenantId = useTenantId()
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    openTasks: 0,
    urgentTasks: 0,
    activeMembers: 0,
  })

  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      if (!tenantId) return
      
      setIsLoading(true)
      try {
        const token = localStorage.getItem('authToken')
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'x-tenant-id': tenantId,
          },
        })
        if (response.ok) {
          const result = await response.json()
          setStats(result.data || result)
        }
      } catch (error) {
        console.error('Failed to fetch stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [tenantId])

  return (
    <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-surface">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">
            Workspace Overview
          </h2>
          <p className="text-on-surface-variant mt-1">
            Welcome back. Your projects are 85% on track this week.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon="folder_special"
          label="Total Projects"
          value={stats.totalProjects}
          trend="+12%"
          color="primary"
        />
        <StatCard
          icon="checklist"
          label="Open Tasks"
          value={stats.openTasks}
          trend="Standard"
          color="secondary"
        />
        <StatCard
          icon="priority_high"
          label="Urgent Tasks"
          value={stats.urgentTasks}
          trend="Due Soon"
          color="tertiary"
        />
        <StatCard
          icon="group"
          label="Active Members"
          value={stats.activeMembers}
          trend="3 Active"
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold font-headline text-on-surface">Active Projects</h3>
            <button className="text-sm font-semibold text-primary hover:underline">View All</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ProjectCard
              title="Internal Branding v2"
              description="Updating the global design tokens and assets for the 2024 rebranding initiative."
              category="DESIGN SYSTEM"
              progress={75}
              icon="token"
              color="primary"
            />
            <ProjectCard
              title="API Documentation"
              description="Finalizing the GraphQL endpoints documentation for the third-party developer portal."
              category="ENGINEERING"
              progress={32}
              icon="layers"
              color="tertiary"
            />
          </div>
        </div>

        <ActivityFeed />
      </div>
    </div>
  )
}
