'use client'

import { memo } from 'react'
import type { PresenceInfo } from '@shared/types'

interface PresenceIndicatorProps {
  viewers: PresenceInfo[]
  maxVisible?: number
}

function PresenceIndicatorComponent({ viewers, maxVisible = 3 }: PresenceIndicatorProps) {
  if (viewers.length === 0) return null

  const visibleViewers = viewers.slice(0, maxVisible)
  const remainingCount = viewers.length - maxVisible

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-tertiary-fixed text-on-tertiary-fixed-variant rounded-full text-xs font-bold">
      <span className="w-2 h-2 bg-tertiary rounded-full animate-pulse" />
      <span>Live: {viewers.length} {viewers.length === 1 ? 'Viewer' : 'Viewers'}</span>
      
      <div className="flex items-center -space-x-2 ml-2">
        {visibleViewers.map((viewer) => (
          <div
            key={viewer.userId}
            className="w-6 h-6 rounded-full bg-surface-container-high border-2 border-tertiary-fixed flex items-center justify-center text-[10px] font-bold text-on-surface-variant"
            title={viewer.userName}
          >
            {viewer.userName.charAt(0).toUpperCase()}
          </div>
        ))}
        {remainingCount > 0 && (
          <div className="w-6 h-6 rounded-full bg-surface-container-high border-2 border-tertiary-fixed flex items-center justify-center text-[10px] font-bold text-on-surface-variant">
            +{remainingCount}
          </div>
        )}
      </div>
    </div>
  )
}

export const PresenceIndicator = memo(PresenceIndicatorComponent)
export default PresenceIndicator
