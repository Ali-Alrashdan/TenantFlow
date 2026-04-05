'use client'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function LoadingSpinner({ size = 'md', className = '' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-2',
    lg: 'h-12 w-12 border-b-2',
  }

  return (
    <div
      className={`animate-spin rounded-full border-primary ${sizeClasses[size]} ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}

interface LoadingPageProps {
  message?: string
}

export function LoadingPage({ message = 'Loading...' }: LoadingPageProps) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-surface">
      <LoadingSpinner size="lg" />
      <p className="mt-4 text-on-surface-variant font-body text-sm">{message}</p>
    </div>
  )
}

interface LoadingOverlayProps {
  message?: string
}

export function LoadingOverlay({ message }: LoadingOverlayProps) {
  return (
    <div className="absolute inset-0 bg-surface/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="flex flex-col items-center">
        <LoadingSpinner size="lg" />
        {message && (
          <p className="mt-4 text-on-surface-variant font-body text-sm">{message}</p>
        )}
      </div>
    </div>
  )
}

interface LoadingCardProps {
  className?: string
}

export function LoadingCard({ className = '' }: LoadingCardProps) {
  return (
    <div className={`bg-surface-container-lowest rounded-xl p-6 animate-pulse ${className}`}>
      <div className="flex items-center gap-4 mb-4">
        <div className="w-12 h-12 rounded-lg bg-surface-container-high" />
        <div className="flex-1">
          <div className="h-4 bg-surface-container-high rounded w-3/4 mb-2" />
          <div className="h-3 bg-surface-container-high rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-surface-container-high rounded w-full" />
        <div className="h-3 bg-surface-container-high rounded w-5/6" />
      </div>
    </div>
  )
}
