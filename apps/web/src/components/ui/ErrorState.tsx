'use client'

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-8 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-error-container flex items-center justify-center mb-6">
        <span className="material-symbols-outlined text-3xl text-on-error-container">
          error
        </span>
      </div>
      <h3 className="text-lg font-bold font-headline text-on-surface mb-2">{title}</h3>
      <p className="text-sm text-on-surface-variant text-center max-w-sm mb-6">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-6 py-3 bg-surface-container-lowest border border-outline-variant/20 text-on-surface rounded-lg font-label font-semibold text-sm hover:bg-surface-container-high transition-all flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-lg">refresh</span>
          Try Again
        </button>
      )}
    </div>
  )
}

interface ErrorPageProps {
  title?: string
  message?: string
  onRetry?: () => void
}

export function ErrorPage({
  title = 'Page Error',
  message = 'We encountered an error loading this page.',
  onRetry,
}: ErrorPageProps) {
  return (
    <div className="flex items-center justify-center h-screen bg-surface">
      <ErrorState title={title} message={message} onRetry={onRetry} />
    </div>
  )
}

interface ErrorBannerProps {
  message: string
  onDismiss?: () => void
  onRetry?: () => void
}

export function ErrorBanner({ message, onDismiss, onRetry }: ErrorBannerProps) {
  return (
    <div className="bg-error-container border border-error/20 rounded-xl p-4 flex items-center gap-4">
      <span className="material-symbols-outlined text-on-error-container">warning</span>
      <p className="flex-1 text-sm text-on-error-container">{message}</p>
      <div className="flex items-center gap-2">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-3 py-1.5 text-xs font-semibold text-on-error-container hover:bg-error/10 rounded transition-colors"
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="p-1 text-on-error-container hover:bg-error/10 rounded transition-colors"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        )}
      </div>
    </div>
  )
}
