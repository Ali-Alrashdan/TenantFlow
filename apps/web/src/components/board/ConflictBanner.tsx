'use client'

import { memo } from 'react'
import type { ConflictError } from '@/hooks/useBoard'

interface ConflictBannerProps {
  conflict: ConflictError | null
  onRefresh: () => void
  onDismiss: () => void
}

function ConflictBannerComponent({ conflict, onRefresh, onDismiss }: ConflictBannerProps) {
  if (!conflict) return null

  return (
    <div className="fixed bottom-24 right-8 z-40 max-w-md animate-in slide-in-from-right">
      <div className="bg-error-container text-on-error-container rounded-2xl shadow-2xl p-4">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-error text-xl mt-0.5">warning</span>
          <div className="flex-1">
            <h4 className="font-bold text-sm mb-1">Conflict Detected</h4>
            <p className="text-xs opacity-90 mb-3">{conflict.message}</p>
            <div className="flex items-center gap-2">
              <button
                onClick={onRefresh}
                className="px-4 py-1.5 bg-error text-on-error rounded-lg font-bold text-xs hover:opacity-90 transition-opacity flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                Refresh Board
              </button>
              <button
                onClick={onDismiss}
                className="px-4 py-1.5 text-on-error-container hover:bg-error/10 rounded-lg font-semibold text-xs transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export const ConflictBanner = memo(ConflictBannerComponent)
export default ConflictBanner
