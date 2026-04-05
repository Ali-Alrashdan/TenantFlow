'use client'

import { useState, useEffect } from 'react'
import { sessionApi } from '@/lib/api'

interface Session {
  id: string
  userAgent: string | null
  ipAddress: string | null
  deviceType: string | null
  browser: string | null
  os: string | null
  location: string | null
  lastActiveAt: string
  createdAt: string
  isCurrent: boolean
}

export default function SessionManagement() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [isRevokingAll, setIsRevokingAll] = useState(false)

  const loadSessions = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await sessionApi.list()
      setSessions(data)
    } catch (err: any) {
      setError(err.message || 'Failed to load sessions')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSessions()
  }, [])

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId)
    try {
      await sessionApi.revoke(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    } catch (err: any) {
      setError(err.message || 'Failed to revoke session')
    } finally {
      setRevokingId(null)
    }
  }

  const handleRevokeAllOther = async () => {
    setIsRevokingAll(true)
    try {
      await sessionApi.revokeAll()
      setSessions((prev) => prev.filter((s) => s.isCurrent))
    } catch (err: any) {
      setError(err.message || 'Failed to revoke sessions')
    } finally {
      setIsRevokingAll(false)
    }
  }

  const getDeviceIcon = (deviceType: string | null) => {
    switch (deviceType?.toLowerCase()) {
      case 'mobile':
        return 'smartphone'
      case 'tablet':
        return 'tablet'
      default:
        return 'computer'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
    return date.toLocaleDateString()
  }

  const otherSessions = sessions.filter((s) => !s.isCurrent)

  return (
    <div className="bg-surface-container-lowest rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-tertiary/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-tertiary">devices</span>
          </div>
          <div>
            <h3 className="text-lg font-bold font-headline text-on-surface">
              Active Sessions
            </h3>
            <p className="text-sm text-on-surface-variant">
              Manage your active login sessions
            </p>
          </div>
        </div>
        {otherSessions.length > 0 && (
          <button
            onClick={handleRevokeAllOther}
            disabled={isRevokingAll}
            className="px-4 py-2 text-sm font-medium text-error hover:bg-error/10 rounded-lg transition-colors disabled:opacity-50"
          >
            {isRevokingAll ? 'Revoking...' : 'Revoke All Other'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-error-container/20 border border-error/30 rounded-lg">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 bg-surface-container-low rounded-lg animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-surface-container-high rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-surface-container-high rounded w-1/3" />
                  <div className="h-3 bg-surface-container-high rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-8">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">
            devices_off
          </span>
          <p className="text-sm text-on-surface-variant">No active sessions found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`p-4 rounded-xl border transition-colors ${
                session.isCurrent
                  ? 'bg-primary/5 border-primary/30'
                  : 'bg-surface-container-low border-transparent hover:border-outline-variant/30'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  session.isCurrent ? 'bg-primary/10' : 'bg-surface-container-high'
                }`}>
                  <span className={`material-symbols-outlined ${
                    session.isCurrent ? 'text-primary' : 'text-on-surface-variant'
                  }`}>
                    {getDeviceIcon(session.deviceType)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-on-surface">
                      {session.browser || 'Unknown Browser'} on {session.os || 'Unknown OS'}
                    </p>
                    {session.isCurrent && (
                      <span className="px-2 py-0.5 bg-primary text-on-primary text-[10px] font-bold rounded-full">
                        CURRENT
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-xs text-on-surface-variant">
                      {session.deviceType || 'Desktop'}
                    </p>
                    {session.ipAddress && (
                      <>
                        <span className="text-on-surface-variant">•</span>
                        <p className="text-xs text-on-surface-variant">{session.ipAddress}</p>
                      </>
                    )}
                    <span className="text-on-surface-variant">•</span>
                    <p className="text-xs text-on-surface-variant">
                      Last active {formatDate(session.lastActiveAt)}
                    </p>
                  </div>
                </div>
                {!session.isCurrent && (
                  <button
                    onClick={() => handleRevokeSession(session.id)}
                    disabled={revokingId === session.id}
                    className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg transition-colors disabled:opacity-50"
                    title="Revoke session"
                  >
                    <span className="material-symbols-outlined text-xl">
                      {revokingId === session.id ? 'hourglass_empty' : 'logout'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-surface-container-low">
        <p className="text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-xs align-middle mr-1">info</span>
          Sessions are automatically revoked after 30 days of inactivity
        </p>
      </div>
    </div>
  )
}
