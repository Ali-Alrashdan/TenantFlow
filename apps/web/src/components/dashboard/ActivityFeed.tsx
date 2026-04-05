'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTenantId } from '@/stores'

interface Activity {
  id: string
  type: string
  description: string
  userId: string
  user: {
    id: string
    firstName: string
    lastName: string
    avatar?: string
  }
  taskId: string
  task: {
    id: string
    title: string
  }
  projectId: string
  project: {
    id: string
    name: string
  }
  createdAt: string
}

function getTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
}

function getActivityIcon(type: string): { icon: string; color: string } {
  switch (type) {
    case 'TASK_CREATED':
      return { icon: 'add', color: 'tertiary' }
    case 'TASK_UPDATED':
      return { icon: 'edit', color: 'primary' }
    case 'TASK_STATUS_CHANGED':
      return { icon: 'check', color: 'green' }
    case 'TASK_ASSIGNED':
      return { icon: 'person_add', color: 'primary' }
    case 'TASK_COMMENTED':
      return { icon: 'comment', color: 'primary' }
    case 'TASK_DELETED':
      return { icon: 'delete', color: 'tertiary' }
    default:
      return { icon: 'info', color: 'primary' }
  }
}

export default function ActivityFeed() {
  const tenantId = useTenantId()
  const [activities, setActivities] = useState<Activity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [limit, setLimit] = useState(5)
  const [hasMore, setHasMore] = useState(true)

  const fetchActivities = useCallback(async (currentLimit: number) => {
    if (!tenantId) return

    setIsLoading(true)
    try {
      const token = localStorage.getItem('authToken')
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/dashboard/activity?limit=${currentLimit}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'x-tenant-id': tenantId,
          },
        }
      )
      if (response.ok) {
        const result = await response.json()
        const data = result.data || result
        setActivities(data)
        setHasMore(data.length >= currentLimit)
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error)
    } finally {
      setIsLoading(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetchActivities(limit)
  }, [fetchActivities, limit])

  const handleLoadMore = () => {
    setLimit((prev) => prev + 5)
  }

  const userName = (activity: Activity) => 
    `${activity.user.firstName} ${activity.user.lastName}`.trim() || 'Unknown'

  return (
    <div className="lg:col-span-1 flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold font-headline text-on-surface">Recent Activity</h3>
        <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors">
          more_horiz
        </button>
      </div>
      <div className="flex-1 bg-surface-container-low rounded-2xl p-6 space-y-6">
        {isLoading && activities.length === 0 ? (
          <div className="text-center py-4 text-on-surface-variant text-sm">
            Loading activities...
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-4 text-on-surface-variant text-sm">
            No recent activity
          </div>
        ) : (
          activities.map((activity) => {
            const { icon, color } = getActivityIcon(activity.type)
            return (
              <div key={activity.id} className="flex gap-4">
                <div className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="w-8 h-8 rounded-full border border-white"
                    alt={userName(activity)}
                    src={activity.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.user.id}`}
                  />
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-surface-container-low rounded-full flex items-center justify-center ${
                    color === 'green' ? 'bg-green-500' :
                    color === 'primary' ? 'bg-primary' :
                    'bg-tertiary'
                  }`}>
                    <span className="material-symbols-outlined text-[8px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {icon}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-on-surface">
                    <span className="font-bold">{userName(activity)}</span>{' '}
                    {activity.description}{' '}
                    <span className="font-semibold text-primary">{activity.task.title}</span>
                  </p>
                  <p className="text-[10px] text-on-surface-variant mt-1">
                    {getTimeAgo(activity.createdAt)} • {activity.project.name}
                  </p>
                </div>
              </div>
            )
          })
        )}
        {hasMore && activities.length > 0 && (
          <button
            onClick={handleLoadMore}
            disabled={isLoading}
            className="w-full py-2 text-xs font-bold text-on-surface-variant border-2 border-dashed border-outline-variant/30 rounded-xl hover:bg-surface-container-high hover:border-outline-variant/50 transition-all disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Load Older Activity'}
          </button>
        )}
      </div>
    </div>
  )
}
